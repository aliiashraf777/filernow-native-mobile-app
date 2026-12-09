// nativeApp\src\features\party\schemas.ts

import { z } from "zod";

import { isValidPhone, normalizePhone } from "@/features/party/lib/phone";
import { PARTY_ADDRESS_MAX, PARTY_ROLE_MAX, PARTY_TYPES } from "@/features/khata/types/types";

/** Validation messages are keys under party:form, translated where the error is shown. */
export type PartyFormErrorKey = "form.nameError" | "form.phoneError" | "form.roleError" | "form.addressError";
const nameError: PartyFormErrorKey = "form.nameError";
const phoneError: PartyFormErrorKey = "form.phoneError";
const roleError: PartyFormErrorKey = "form.roleError";
const addressError: PartyFormErrorKey = "form.addressError";

export const partySchema = z.object({
    name: z.string().trim().min(2, nameError),
    phone: z
        .string()
        .trim()
        .transform(normalizePhone)
        .refine((p) => p === "" || isValidPhone(p), phoneError)
        .optional(),
    type: z.enum(PARTY_TYPES),
    /** A PartyRolePreset key, or "" for no role. */
    rolePreset: z.string(),
    /** Used only when rolePreset is "other". */
    roleCustom: z.string().trim().max(PARTY_ROLE_MAX, roleError),
    address: z.string().trim().max(PARTY_ADDRESS_MAX, addressError),
});
export type PartyFormValues = z.infer<typeof partySchema>;
