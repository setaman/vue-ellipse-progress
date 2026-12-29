import { describe, it, expect } from "vite-plus/test";
import { mountCircle } from "@/../tests/helper";

describe("[ CircleContainer.vue ]", () => {
  describe("#reverse", () => {
    const circleWrapper = mountCircle({ reverse: true });
    it("it applies .ep-revers class to circle container ", () => {
      expect(circleWrapper.classes("ep-reverse")).to.be.true;
    });
  });
});
