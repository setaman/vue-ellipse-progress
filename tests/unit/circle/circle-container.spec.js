import { describe, it, expect } from "vite-plus/test";
import CircleContainer from "@/components/Circle/CircleContainer.vue";
import { containerProps, factory } from "@/../tests/helper";

const localFactory = (props) =>
  factory({ container: CircleContainer, props: containerProps(props), isCircleFactory: false });

describe("[ CircleContainer.vue ]", () => {
  describe("#reverse", () => {
    const circleWrapper = localFactory({ reverse: true });
    it("it applies .ep-revers class to circle container ", () => {
      expect(circleWrapper.classes("ep-reverse")).to.be.true;
    });
  });
});
