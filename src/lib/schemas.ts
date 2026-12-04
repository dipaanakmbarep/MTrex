import { z } from "zod";
import { METREX_ERRORS } from "@/lib/errors";

export const TransactionTypeSchema = z.enum([
  "INCOME",
  "EXPENSE",
  "TRANSFER",
  "ADJUSTMENT",
]);

export const SyncStatusSchema = z.enum(["pending", "synced", "failed"]);

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const optionalStr = z
  .string()
  .nullish()
  .transform((v) => v ?? "");

export const TransactionSchema = z
  .object({
    transaction_id: z.string().uuid("ID transaksi tidak valid."),
    transaction_date: z
      .string()
      .regex(dateRegex, "Format tanggal harus YYYY-MM-DD."),
    transaction_type: TransactionTypeSchema,
    account_id: z.string().min(1, "Akun wajib dipilih."),
    amount: z
      .number({ invalid_type_error: METREX_ERRORS.EMPTY_AMOUNT })
      .finite(METREX_ERRORS.EMPTY_AMOUNT),
    category_id: optionalStr,
    description: optionalStr.pipe(z.string().max(200)),
    to_account_id: optionalStr,
    note: optionalStr.pipe(z.string().max(500)),
    created_at: z.string().min(1),
    sync_status: SyncStatusSchema.default("pending"),
  })
  .superRefine((data, ctx) => {
    if (data.transaction_type === "ADJUSTMENT") {
      if (data.amount === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["amount"],
          message: METREX_ERRORS.EMPTY_AMOUNT,
        });
      }
    } else if (data.amount <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amount"],
        message: METREX_ERRORS.EMPTY_AMOUNT,
      });
    }

    if (data.transaction_type === "TRANSFER") {
      if (!data.to_account_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["to_account_id"],
          message: "Akun tujuan wajib dipilih.",
        });
      } else if (data.to_account_id === data.account_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["to_account_id"],
          message: "Akun tujuan tidak boleh sama dengan akun asal.",
        });
      }
    }
  });

export const SyncBatchSchema = z.object({
  transactions: z.array(TransactionSchema).min(1).max(200),
});

export const AccountUpdateSchema = z.object({
  account_id: z.string().min(1),
  account_name: z.string().min(1).max(60),
  opening_balance: z.number().finite().min(0),
  current_balance: z.number().finite().optional(),
  currency: z.literal("IDR").default("IDR"),
  is_active: z.boolean().default(true),
});

export const SavingSchema = z.object({
  saving_id: z.string().min(1),
  saving_name: z.string().min(1, "Nama target tabungan wajib diisi.").max(80),
  target_amount: z
    .number({ invalid_type_error: METREX_ERRORS.EMPTY_AMOUNT })
    .finite()
    .positive(METREX_ERRORS.EMPTY_AMOUNT),
  current_amount: z.number().finite().min(0).default(0),
  progress: z.number().finite().min(0).max(100).default(0),
  status: z.enum(["ACTIVE", "COMPLETED", "PAUSED"]).default("ACTIVE"),
  note: optionalStr.pipe(z.string().max(400)),
});

export const SavingsContributionSchema = z.object({
  contribution_id: z.string().uuid(),
  saving_id: z.string().min(1, "Target tabungan wajib dipilih."),
  contribution_date: z
    .string()
    .regex(dateRegex, "Format tanggal harus YYYY-MM-DD."),
  amount: z
    .number({ invalid_type_error: METREX_ERRORS.EMPTY_AMOUNT })
    .finite()
    .positive(METREX_ERRORS.EMPTY_AMOUNT),
  contribution_type: z.enum(["DEPOSIT", "WITHDRAWAL"]),
  source_account_id: z.string().min(1, "Akun sumber wajib dipilih."),
  note: optionalStr.pipe(z.string().max(400)),
  created_at: z.string().min(1),
});

export const WishlistSchema = z.object({
  wishlist_id: z.string().min(1),
  item_name: z.string().min(1, "Nama item wishlist wajib diisi.").max(100),
  estimated_price: z
    .number({ invalid_type_error: METREX_ERRORS.EMPTY_AMOUNT })
    .finite()
    .positive(METREX_ERRORS.EMPTY_AMOUNT),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  status: z
    .enum(["PLANNING", "SAVING", "PURCHASED", "CANCELLED"])
    .default("PLANNING"),
  linked_saving_id: optionalStr,
  url: optionalStr
    .pipe(z.string().max(500))
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "URL harus diawali http:// atau https://" }
    ),
  note: optionalStr.pipe(z.string().max(400)),
});

export const AuditRecordSchema = z.object({
  audit_id: z.string().uuid(),
  audit_date: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD."),
  account_id: z.string().min(1, "Akun wajib dipilih."),
  system_balance: z.number().finite(),
  actual_balance: z.number().finite(),
  difference: z.number().finite(),
  note: optionalStr.pipe(z.string().max(400)),
  audit_method: z.enum(["MANUAL", "ADJUSTMENT"]),
});

export const EntityMutationSchema = z.object({
  entity_type: z.enum([
    "accounts",
    "categories",
    "savings",
    "savings_contributions",
    "wishlist",
    "audits",
  ]),
  operation: z.enum(["create", "update", "delete"]),
  id: z.string().min(1),
  payload: z.record(z.unknown()).optional(),
});
