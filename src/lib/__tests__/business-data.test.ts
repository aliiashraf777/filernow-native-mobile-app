// nativeApp\src\lib\__tests__\business-data.test.ts

import { describe, expect, it, jest } from "@jest/globals";

import { EMPTY_DEMO_DATA, EMPTY_LOCAL, EMPTY_REMOTE, useKhataStore } from "@/features/khata/store/khata-store";
import { purgeBusinessData, registerBusinessPurger } from "@/lib/business-data";

jest.mock("@/lib/id", () => ({ newId: () => "id" }));
jest.mock("@/lib/toast", () => ({ toast: Object.assign(jest.fn(), { error: jest.fn(), success: jest.fn() }) }));

describe("purgeBusinessData", () => {
    it("calls every registered cleaner for every business", () => {
        const seen: string[] = [];
        const off = registerBusinessPurger((id) => seen.push(id));
        purgeBusinessData(["b1", "b2"]);
        off();
        purgeBusinessData(["b3"]);
        expect(seen).toEqual(["b1", "b2"]);
    });

    it("empties the Khata store for that business only", () => {
        useKhataStore.setState({
            data: { gone: EMPTY_LOCAL, kept: EMPTY_LOCAL },
            remote: { gone: EMPTY_REMOTE, kept: EMPTY_REMOTE },
            demoData: { gone: EMPTY_DEMO_DATA },
            dataMode: { gone: "demo", kept: "blank" },
        });
        purgeBusinessData(["gone"]);
        const s = useKhataStore.getState();
        expect(Object.keys(s.data)).toEqual(["kept"]);
        expect(Object.keys(s.remote)).toEqual(["kept"]);
        expect(s.demoData).toEqual({});
        expect(s.dataMode).toEqual({ kept: "blank" });
    });
});
