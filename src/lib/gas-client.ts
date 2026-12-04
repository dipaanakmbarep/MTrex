import { METREX_ERRORS } from "@/lib/errors";

export function isGasConfigured(): boolean {
  return Boolean(
    process.env.METREX_GAS_URL?.trim() && process.env.METREX_API_SECRET?.trim()
  );
}

export interface GasResult<T = unknown> {
  ok: boolean;
  data?: T;
  request_id?: string;
  errorCode?: "GAS_NOT_CONFIGURED" | "AUTH_ERROR" | "GAS_ERROR";
  rawErrorCode?: string;
  message?: string;
}

function parseGasBody<T>(
  rawText: string,
  status: number,
  action: string
): GasResult<T> {
  const trimmed = rawText.trim();

  // Detect HTML error/login/deployment page returned by Google Apps Script
  if (trimmed.startsWith("<") || trimmed.toLowerCase().includes("<!doctype html")) {
    console.error(
      `[MeTrex GAS] ${action} returned HTML instead of JSON (HTTP ${status}):`,
      trimmed.slice(0, 300)
    );
    return {
      ok: false,
      errorCode: "GAS_ERROR",
      message: METREX_ERRORS.GAS_ERROR,
    };
  }

  let json: {
    ok?: boolean;
    request_id?: string;
    error_code?: string;
    code?: string;
    message?: string;
    data?: T;
  } | null = null;

  try {
    json = JSON.parse(trimmed);
  } catch (err) {
    console.error(
      `[MeTrex GAS] ${action} invalid JSON (HTTP ${status}):`,
      err,
      trimmed.slice(0, 300)
    );
    return {
      ok: false,
      errorCode: "GAS_ERROR",
      message: METREX_ERRORS.GAS_ERROR,
    };
  }

  if (!json || json.ok === false) {
    const errCode = (json?.error_code || json?.code || "").toUpperCase();
    console.error(`[MeTrex GAS] ${action} failed:`, {
      status,
      error_code: errCode,
      request_id: json?.request_id,
      message: json?.message,
    });

    if (
      errCode === "UNAUTHORIZED" ||
      errCode === "FORBIDDEN" ||
      errCode === "INVALID_API_KEY" ||
      status === 401 ||
      status === 403
    ) {
      return {
        ok: false,
        request_id: json?.request_id,
        errorCode: "AUTH_ERROR",
        rawErrorCode: errCode,
        message: METREX_ERRORS.AUTH_ERROR,
      };
    }

    return {
      ok: false,
      request_id: json?.request_id,
      errorCode: "GAS_ERROR",
      rawErrorCode: errCode,
      message: METREX_ERRORS.GAS_ERROR,
    };
  }

  return {
    ok: true,
    request_id: json.request_id,
    data: (json.data !== undefined ? json.data : (json as unknown as T)) as T,
  };
}

export async function callGasGet<T = unknown>(
  action: string
): Promise<GasResult<T>> {
  const gasUrl = process.env.METREX_GAS_URL?.trim();
  const apiKey = process.env.METREX_API_SECRET?.trim();

  if (!gasUrl || !apiKey) {
    return {
      ok: false,
      errorCode: "GAS_NOT_CONFIGURED",
      message: METREX_ERRORS.GAS_ERROR,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);

  try {
    const url = new URL(gasUrl);
    url.searchParams.set("action", action);
    url.searchParams.set("api_key", apiKey);

    const response = await fetch(url.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
    });

    const rawText = await response.text();
    if (response.status === 401 || response.status === 403) {
      console.error(`[MeTrex GAS GET] ${action} HTTP ${response.status}`);
      return {
        ok: false,
        errorCode: "AUTH_ERROR",
        message: METREX_ERRORS.AUTH_ERROR,
      };
    }

    return parseGasBody<T>(rawText, response.status, `GET:${action}`);
  } catch (err) {
    console.error(`[MeTrex GAS GET] ${action} network/timeout error:`, err);
    return {
      ok: false,
      errorCode: "GAS_ERROR",
      message: METREX_ERRORS.GAS_ERROR,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function callGas<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<GasResult<T>> {
  const gasUrl = process.env.METREX_GAS_URL?.trim();
  const apiKey = process.env.METREX_API_SECRET?.trim();

  if (!gasUrl || !apiKey) {
    return {
      ok: false,
      errorCode: "GAS_NOT_CONFIGURED",
      message: METREX_ERRORS.GAS_ERROR,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(gasUrl, {
      method: "POST",
      redirect: "follow",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        api_key: apiKey,
        action,
        payload,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    const rawText = await response.text();
    if (response.status === 401 || response.status === 403) {
      console.error(`[MeTrex GAS POST] ${action} HTTP ${response.status}`);
      return {
        ok: false,
        errorCode: "AUTH_ERROR",
        message: METREX_ERRORS.AUTH_ERROR,
      };
    }

    return parseGasBody<T>(rawText, response.status, `POST:${action}`);
  } catch (err) {
    console.error(`[MeTrex GAS POST] ${action} network/timeout error:`, err);
    return {
      ok: false,
      errorCode: "GAS_ERROR",
      message: METREX_ERRORS.GAS_ERROR,
    };
  } finally {
    clearTimeout(timer);
  }
}
