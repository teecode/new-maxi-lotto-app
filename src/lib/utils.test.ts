import { describe, expect, it } from "vitest";
import { maskPublicName } from "./utils";

describe("maskPublicName", () => {
  it("keeps initials clean and masks full names, usernames, and phones", () => {
    expect(maskPublicName("C. O.")).toBe("C. O.");
    expect(maskPublicName("Chidi Okafor")).toBe("Ch***i Ok***r");
    expect(maskPublicName("08031234567")).toBe("080****4567");
    expect(maskPublicName("Timilehin")).toBe("Ti***n");
    expect(maskPublicName("")).toBe("Pl***er");
  });
});
