// nativeApp\src\features\khata\lib\export-file.ts

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Directory, File, Paths } from "expo-file-system";

import { suspendLockWhile } from "@/features/app-lock/lib/lock-suspension";

export const MIME = {
    pdf: "application/pdf",
    csv: "text/csv",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    json: "application/json"
} as const;

// iOS share sheet needs a UTI as well as a MIME type
const UTI: Record<string, string> = {
    [MIME.pdf]: "com.adobe.pdf",
    [MIME.csv]: "public.comma-separated-values-text",
    [MIME.xlsx]: "org.openxmlformats.spreadsheetml.sheet",
    [MIME.json]: "public.json",
};

export type DeliverMode = "save" | "save-new" | "share"; // save-new = ignore the remembered folder and ask again
export type DeliverResult = "saved" | "shared" | "cancelled";
export type ExportKind = "pdf" | "xlsx" | "csv";
/** One writer per file type (used by ExportFlow). Each builds its rows when called, so the export uses the latest filter. */
export type Exporters = Record<ExportKind, (name: string, mode: DeliverMode) => Promise<DeliverResult>>;
type Data = string | Uint8Array;
type DataEncoding = "base64";
type FileData = { name: string; mime: string } & (
    | { data: Uint8Array; encoding?: never }
    | { data: string; encoding?: DataEncoding }
);

const DIR_KEY = "khata-export-dir";
/** The folder the user picked for Save to device, if any (restore opens its file picker there). */
export const savedFolderUri = () => AsyncStorage.getItem(DIR_KEY);
const isCancel = (e: unknown) => /cancel/i.test(e instanceof Error ? e.message : String(e));

/* ------------------------------ SAVE ------------------------------ */
/**
 * "Download": writes a real copy into a folder the user picked once.
 * The folder is remembered, so later exports save with no picker (and no trip to the background).
 * If the remembered folder stops working (permission revoked, folder deleted), we ask again.
 */
async function saveCopy(data: Data, name: string, mime: string, forcePick: boolean, encoding?: DataEncoding): Promise<DeliverResult> {
    const savedUri = forcePick ? null : await AsyncStorage.getItem(DIR_KEY);
    const writeOptions = encoding ? { encoding } : undefined;
    if (savedUri) {
        try {
            new Directory(savedUri).createFile(name, mime).write(data, writeOptions);
            return "saved";
        } catch {
            await AsyncStorage.removeItem(DIR_KEY);
        }
    }

    let dir: Directory;
    try {
        // the picker backgrounds the app: pause the PIN auto-lock meanwhile
        dir = await suspendLockWhile(() => Directory.pickDirectoryAsync());
    } catch (e) {
        if (isCancel(e)) return "cancelled";
        throw e;
    }
    dir.createFile(name, mime).write(data, writeOptions);
    await AsyncStorage.setItem(DIR_KEY, dir.uri);
    return "saved";
}

/* ------------------------------ SHARE ------------------------------ */
async function shareCopy(data: Data, name: string, mime: string, encoding?: DataEncoding): Promise<DeliverResult> {
    // sharing needs a file on disk, under the real name
    const file = new File(Paths.cache, name);
    if (file.exists) file.delete();
    file.create();
    file.write(data, encoding ? { encoding } : undefined);

    if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing is not available on this device");
    await suspendLockWhile(() => Sharing.shareAsync(file.uri, { mimeType: mime, UTI: UTI[mime], dialogTitle: name }));
    return "shared";
}

/* ------------------------------ PUBLIC ------------------------------ */
export async function deliverFile(
    { name, mime, data, encoding }: FileData,
    mode: DeliverMode = "share",
): Promise<DeliverResult> {
    return mode === "share"
        ? shareCopy(data, name, mime, encoding)
        : saveCopy(data, name, mime, mode === "save-new", encoding);
}

export async function deliverPdf(html: string, name: string, mode: DeliverMode = "share") {
    // base64: we never read expo-print's own temp file (Expo Go blocks that, which broke the old copy step).
    // A4 in points.
    const { base64 } = await Print.printToFileAsync({ html, width: 595, height: 842, base64: true });
    if (!base64) throw new Error("PDF generation returned no data");
    return deliverFile({ name, mime: MIME.pdf, data: base64, encoding: "base64" }, mode);
}