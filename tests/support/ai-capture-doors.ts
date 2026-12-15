// F-020: the operations of the AI capture contract whose door a later task builds. Until then each answers 501, and the
// generic door inventory (tests/system/door-inventory.test.ts) lets exactly these through, for F-020's contract only. The list
// only shrinks: the task that builds a door removes its operation here, and it is empty when F-020 is done.
// T052 built the last one (`finishCaptureFollowUps`), so the list is empty and the inventory lets no F-020 door answer 501.
export const AI_CAPTURE_DOORS_NOT_BUILT: readonly string[] = [];
