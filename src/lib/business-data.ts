// nativeApp\src\lib\business-data.ts

/**
 * One list of "who keeps data per business id". Every persisted store that keys data by business
 * registers a cleaner here, so deleting a business or erasing the phone empties all of them in one
 * call and a new store can't be forgotten (stored data checklist item 4).
 */
type BusinessPurger = (businessId: string) => void;

const purgers = new Set<BusinessPurger>();

export function registerBusinessPurger(purge: BusinessPurger) {
    purgers.add(purge);
    return () => {
        purgers.delete(purge);
    };
}

/** Removes everything this phone keeps for these businesses, in every registered store. */
export function purgeBusinessData(businessIds: string[]) {
    for (const id of businessIds) for (const purge of purgers) purge(id);
}
