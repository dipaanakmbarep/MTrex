/**
 * MeTrex — Google Apps Script Web App Backend (Code.gs)
 *
 * Kontrak Baku:
 * - GET:  ${METREX_GAS_URL}?action=<ACTION>&api_key=${METREX_API_SECRET}
 * - POST: { "api_key": "<METREX_API_SECRET>", "action": "<ACTION_NAME>", "payload": { ... } }
 * - Response Sukses: { "ok": true, "request_id": "...", "data": ... }
 * - Response Gagal:  { "ok": false, "request_id": "...", "error_code": "...", "message": "..." }
 */

var SHEET_CONFIG = {
  Accounts: {
    key: "account_id",
    headers: ["account_id", "account_name", "opening_balance", "current_balance", "currency", "is_active"]
  },
  Transactions: {
    key: "transaction_id",
    headers: ["transaction_id", "transaction_date", "transaction_type", "account_id", "amount", "category_id", "description", "to_account_id", "note", "created_at", "sync_status"]
  },
  Categories: {
    key: "category_id",
    headers: ["category_id", "category_name", "category_type", "is_active"]
  },
  Savings: {
    key: "saving_id",
    headers: ["saving_id", "saving_name", "target_amount", "current_amount", "progress", "status", "note"]
  },
  SavingsContributions: {
    key: "contribution_id",
    headers: ["contribution_id", "saving_id", "contribution_date", "amount", "contribution_type", "source_account_id", "note", "created_at"]
  },
  Wishlist: {
    key: "wishlist_id",
    headers: ["wishlist_id", "item_name", "estimated_price", "priority", "status", "linked_saving_id", "url", "note"]
  },
  Audit: {
    key: "audit_id",
    headers: ["audit_id", "audit_date", "account_id", "system_balance", "actual_balance", "difference", "note", "audit_method"]
  },
  AuditLogs: {
    key: "log_id",
    headers: ["log_id", "event_time", "action", "entity_type", "entity_id", "details", "actor", "request_id"]
  }
};

function okResponse(requestId, data) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, request_id: requestId, data: data }))
    .setMimeType(ContentService.MimeType.JSON);
}

function errResponse(requestId, errorCode, message) {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: false, request_id: requestId, error_code: errorCode, message: message }))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  var cfg = SHEET_CONFIG[name];
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (cfg) sheet.appendRow(cfg.headers);
  } else if (sheet.getLastRow() === 0 && cfg) {
    sheet.appendRow(cfg.headers);
  }
  return sheet;
}

function readSheetObjects(name) {
  var sheet = getOrCreateSheet(name);
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = values[i][j];
    }
    rows.push(obj);
  }
  return rows;
}

function upsertRow(sheetName, record) {
  var cfg = SHEET_CONFIG[sheetName];
  var sheet = getOrCreateSheet(sheetName);
  var keyValue = String(record[cfg.key] || "");
  var values = sheet.getDataRange().getValues();
  var rowValues = cfg.headers.map(function (h) {
    return record[h] !== undefined && record[h] !== null ? record[h] : "";
  });
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][0]) === keyValue) {
      sheet.getRange(i + 1, 1, 1, cfg.headers.length).setValues([rowValues]);
      return "updated";
    }
  }
  sheet.appendRow(rowValues);
  return "inserted";
}

function deleteRowByKey(sheetName, keyValue) {
  var sheet = getOrCreateSheet(sheetName);
  var values = sheet.getDataRange().getValues();
  for (var i = values.length - 1; i >= 1; i--) {
    if (String(values[i][0]) === String(keyValue)) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

function appendLog(action, entityType, entityId, details, requestId) {
  upsertRow("AuditLogs", {
    log_id: Utilities.getUuid(),
    event_time: new Date().toISOString(),
    action: action,
    entity_type: entityType,
    entity_id: entityId,
    details: details,
    actor: "metrex-api",
    request_id: requestId
  });
}

function safeNumber_(val) {
  if (val === null || val === undefined || val === "") return 0;
  var n = Number(val);
  return isFinite(n) ? n : 0;
}

function getAccountsWithBalance_() {
  var accounts = readSheetObjects("Accounts");
  var transactions = readSheetObjects("Transactions");
  return accounts.map(function (acc) {
    var bal = safeNumber_(acc.opening_balance);
    for (var i = 0; i < transactions.length; i++) {
      var tx = transactions[i];
      var amt = safeNumber_(tx.amount);
      if (String(tx.account_id) === String(acc.account_id)) {
        if (tx.transaction_type === "INCOME" || tx.transaction_type === "ADJUSTMENT") {
          bal += amt;
        } else if (tx.transaction_type === "EXPENSE" || tx.transaction_type === "TRANSFER") {
          bal -= amt;
        }
      }
      if (tx.transaction_type === "TRANSFER" && String(tx.to_account_id) === String(acc.account_id)) {
        bal += amt;
      }
    }
    acc.opening_balance = safeNumber_(acc.opening_balance);
    acc.current_balance = safeNumber_(bal);
    return acc;
  });
}

function computeDashboardSummary_() {
  var accounts = getAccountsWithBalance_();
  var totalAssets = 0;
  for (var i = 0; i < accounts.length; i++) {
    if (accounts[i].is_active !== false && String(accounts[i].is_active).toLowerCase() !== "false") {
      totalAssets += safeNumber_(accounts[i].current_balance);
    }
  }
  return {
    accounts: accounts,
    total_assets: safeNumber_(totalAssets)
  };
}

function isAuthorized(apiKey) {
  var expected = PropertiesService.getScriptProperties().getProperty("METREX_API_SECRET");
  return Boolean(expected && apiKey === expected);
}

function doGet(e) {
  var requestId = Utilities.getUuid();
  var params = (e && e.parameter) || {};
  if (!isAuthorized(params.api_key)) {
    return errResponse(requestId, "UNAUTHORIZED", "Invalid api_key");
  }
  var action = params.action || "health";
  if (action === "health") return okResponse(requestId, { status: "ok" });
  if (action === "dashboard") {
    return okResponse(requestId, computeDashboardSummary_());
  }
  if (action === "accounts") {
    return okResponse(requestId, getAccountsWithBalance_());
  }
  if (action === "bootstrap" || action === "export_all") {
    var summary = computeDashboardSummary_();
    return okResponse(requestId, {
      accounts: summary.accounts,
      total_assets: summary.total_assets,
      transactions: readSheetObjects("Transactions"),
      categories: readSheetObjects("Categories"),
      savings: readSheetObjects("Savings"),
      savings_contributions: readSheetObjects("SavingsContributions"),
      wishlist: readSheetObjects("Wishlist"),
      audits: readSheetObjects("Audit"),
      audit_logs: readSheetObjects("AuditLogs")
    });
  }
  var map = {
    accounts: "Accounts",
    transactions: "Transactions",
    categories: "Categories",
    savings: "Savings",
    savings_contributions: "SavingsContributions",
    wishlist: "Wishlist",
    audits: "Audit",
    audit_logs: "AuditLogs"
  };
  if (map[action]) return okResponse(requestId, readSheetObjects(map[action]));
  return errResponse(requestId, "UNKNOWN_ACTION", "Unknown GET action: " + action);
}

function doPost(e) {
  var requestId = Utilities.getUuid();
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!isAuthorized(body.api_key)) {
      return errResponse(requestId, "UNAUTHORIZED", "Invalid api_key");
    }
    var action = body.action;
    var payload = body.payload || {};

    if (action === "update_account_opening_balance") {
      var accs = readSheetObjects("Accounts");
      var target = null;
      for (var a = 0; a < accs.length; a++) {
        if (String(accs[a].account_id) === String(payload.account_id)) {
          target = accs[a];
          break;
        }
      }
      var accObj = target || { account_id: payload.account_id, account_name: payload.account_name || payload.account_id, current_balance: 0, currency: "IDR", is_active: true };
      accObj.opening_balance = Number(payload.opening_balance || 0);
      upsertRow("Accounts", accObj);
      appendLog("UPDATE_OPENING_BALANCE", "Accounts", accObj.account_id, String(accObj.opening_balance), requestId);
      return okResponse(requestId, accObj);
    }

    if (action === "sync_transactions") {
      var list = payload.transactions || [];
      var existing = readSheetObjects("Transactions");
      var seen = {};
      for (var i = 0; i < existing.length; i++) seen[String(existing[i].transaction_id)] = true;
      var syncedIds = [];
      var duplicateIds = [];
      for (var j = 0; j < list.length; j++) {
        var tx = list[j];
        var txId = String(tx.transaction_id || "");
        if (!txId) continue;
        tx.sync_status = "synced";
        upsertRow("Transactions", tx);
        if (seen[txId]) duplicateIds.push(txId);
        else { seen[txId] = true; syncedIds.push(txId); }
      }
      appendLog("SYNC_TRANSACTIONS", "Transactions", "batch", "synced=" + syncedIds.length + ",dup=" + duplicateIds.length, requestId);
      return okResponse(requestId, { synced_ids: syncedIds, duplicate_ids: duplicateIds });
    }

    if (action === "create_transaction" || action === "update_transaction") {
      payload.sync_status = "synced";
      var res = upsertRow("Transactions", payload);
      appendLog(action.toUpperCase(), "Transactions", payload.transaction_id, res, requestId);
      return okResponse(requestId, payload);
    }
    if (action === "delete_transaction") {
      var delTx = deleteRowByKey("Transactions", payload.transaction_id);
      appendLog("DELETE_TRANSACTION", "Transactions", payload.transaction_id, String(delTx), requestId);
      return okResponse(requestId, { deleted: delTx });
    }

    if (action === "create_category" || action === "update_category") {
      upsertRow("Categories", payload);
      return okResponse(requestId, payload);
    }
    if (action === "delete_category") {
      return okResponse(requestId, { deleted: deleteRowByKey("Categories", payload.category_id) });
    }

    if (action === "create_saving" || action === "update_saving") {
      upsertRow("Savings", payload);
      return okResponse(requestId, payload);
    }
    if (action === "delete_saving") {
      return okResponse(requestId, { deleted: deleteRowByKey("Savings", payload.saving_id) });
    }

    if (action === "create_saving_contribution") {
      upsertRow("SavingsContributions", payload);
      return okResponse(requestId, payload);
    }
    if (action === "delete_saving_contribution") {
      return okResponse(requestId, { deleted: deleteRowByKey("SavingsContributions", payload.contribution_id) });
    }

    if (action === "create_wishlist" || action === "update_wishlist") {
      upsertRow("Wishlist", payload);
      return okResponse(requestId, payload);
    }
    if (action === "delete_wishlist") {
      return okResponse(requestId, { deleted: deleteRowByKey("Wishlist", payload.wishlist_id) });
    }

    if (action === "create_audit") {
      upsertRow("Audit", payload);
      return okResponse(requestId, payload);
    }
    if (action === "delete_audit") {
      return okResponse(requestId, { deleted: deleteRowByKey("Audit", payload.audit_id) });
    }

    return errResponse(requestId, "UNKNOWN_ACTION", "Unknown POST action: " + action);
  } catch (err) {
    return errResponse(requestId, "SERVER_ERROR", String(err));
  } finally {
    lock.releaseLock();
  }
}
