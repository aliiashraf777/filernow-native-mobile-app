// nativeApp\src\features\business-khata\store\__tests__\business-khata-store.test.ts

import { describe, expect, it, jest } from "@jest/globals";

import { createDemoBusinessKhata } from "@/features/business-khata/data/demo-business-khata";
import { useBusinessKhataStore } from "@/features/business-khata/store/business-khata-store";
import { useKhataStore } from "@/features/khata/store/khata-store";
import { purgeBusinessData } from "@/lib/business-data";

jest.mock("@/lib/id", () => ({ newId: () => "id" }));
jest.mock("@/lib/toast", () => ({ toast: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }) }));

const sample = createDemoBusinessKhata(new Date(2026, 11, 11));

describe("business khata store", () => {
    it("seeds a demo copy when the business enters Demo and drops it on Live", () => {
        useKhataStore.setState({ dataMode: { b1: "demo" } });
        expect(useBusinessKhataStore.getState().demoData.b1?.stockItems.length).toBeGreaterThan(0);
        useKhataStore.setState({ dataMode: { b1: "blank" } });
        expect(useBusinessKhataStore.getState().demoData.b1).toBeUndefined();
    });

    it("restores additively: new ids are added, existing ones are kept as they are", () => {
        const edited = { ...sample.stockItems[0], name: "Edited on this phone" };
        useBusinessKhataStore.setState({ data: { b2: { ...sample, stockItems: [edited], cashEntries: [] } } });
        const added = useBusinessKhataStore.getState().restoreBusinessKhata("b2", sample);
        const data = useBusinessKhataStore.getState().data.b2;
        expect(added.stockItems).toBe(sample.stockItems.length - 1);
        expect(added.cashEntries).toBe(sample.cashEntries.length);
        expect(data.stockItems.find((i) => i.id === edited.id)?.name).toBe("Edited on this phone");
        expect(useBusinessKhataStore.getState().restoreBusinessKhata("b2", sample).cashEntries).toBe(0);
    });

    it("is emptied by purgeBusinessData", () => {
        useBusinessKhataStore.setState({ data: { gone: sample, kept: sample }, demoData: { gone: sample } });
        purgeBusinessData(["gone"]);
        const s = useBusinessKhataStore.getState();
        expect(Object.keys(s.data)).toEqual(["kept"]);
        expect(s.demoData).toEqual({});
    });
});
