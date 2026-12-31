import { describe, it, expect } from "vite-plus/test";
import { mountCircle } from "@/../tests/helper";

const localFactory = (props) => mountCircle({ colorFill: "black", emptyColorFill: "black", ...props });

const linePositionTests = (linePositionProp, selector, half = false, empty = false) => {
  describe("linePosition.mode", () => {
    describe("linePosition.mode.center", () => {
      const wrapper = localFactory({ [linePositionProp]: "center", half });
      const fillCircleWrapper = wrapper.find(selector);
      const { circle } = wrapper.vm;

      it("calculates the radius correctly", () => {
        const expectedRadius = empty ? circle.emptyRadius.value : circle.radius.value;
        const fillCircleRadius = empty ? circle.emptyFillRadius.value : circle.fillRadius.value;
        expect(fillCircleRadius).to.equal(expectedRadius);
      });

      it("applies the radius to SVG elements correctly", () => {
        let expectedValue = "";
        if (half) {
          expectedValue = empty ? circle.emptyFillPath.value : circle.fillPath.value;
        } else {
          expectedValue = empty ? circle.emptyRadius.value : circle.radius.value;
        }
        const value = fillCircleWrapper.element.getAttribute(half ? "d" : "r");
        expect(value).to.equal(`${expectedValue}`);
      });
    });
    describe("linePosition.mode.in", () => {
      const thickness = 20;
      const size = 200;
      const wrapper = localFactory({
        [linePositionProp]: "in",
        half,
        size,
        thickness,
        emptyThickness: thickness,
      });
      const fillCircleWrapper = wrapper.find(selector);
      const { circle } = wrapper.vm;

      it("calculates the radius correctly", () => {
        const expectedRadius = (empty ? circle.emptyRadius.value : circle.radius.value) + thickness / 2;
        const fillCircleRadius = empty ? circle.emptyFillRadius.value : circle.fillRadius.value;
        expect(fillCircleRadius).to.equal(expectedRadius);
      });

      it("applies the radius to SVG elements correctly", () => {
        let expectedValue = "";
        const expectedRadius = (empty ? circle.emptyRadius.value : circle.radius.value) + thickness / 2;
        if (half) {
          expectedValue = ` M ${size / 2 - expectedRadius}, ${size / 2} a ${expectedRadius},${expectedRadius} 0 1,1 ${
            expectedRadius * 2
          },0`;
        } else {
          expectedValue = expectedRadius;
        }
        const value = fillCircleWrapper.element.getAttribute(half ? "d" : "r");
        expect(value).to.equal(`${expectedValue}`);
      });
    });
    describe("linePosition.mode.out", () => {
      const thickness = 20;
      const size = 200;
      const offset = 0;
      const wrapper = localFactory({
        [linePositionProp]: `out ${offset}`,
        half,
        size,
        thickness,
        emptyThickness: thickness,
      });
      const fillCircleWrapper = wrapper.find(selector);
      const { circle } = wrapper.vm;

      it("calculates the radius correctly", () => {
        const calculatedOffset = thickness / 2 + offset;
        const expectedRadius = (empty ? circle.emptyRadius.value : circle.radius.value) - calculatedOffset;
        const fillCircleRadius = empty ? circle.emptyFillRadius.value : circle.fillRadius.value;
        expect(fillCircleRadius).to.equal(expectedRadius);
      });

      it("applies the radius to SVG elements correctly", () => {
        const calculatedOffset = thickness / 2 + offset;
        let expectedValue = "";
        const expectedRadius = (empty ? circle.emptyRadius.value : circle.radius.value) - calculatedOffset;
        if (half) {
          expectedValue = ` M ${size / 2 - expectedRadius}, ${size / 2} a ${expectedRadius},${expectedRadius} 0 1,1 ${
            expectedRadius * 2
          },0`;
        } else {
          expectedValue = expectedRadius;
        }
        const value = fillCircleWrapper.element.getAttribute(half ? "d" : "r");
        expect(value).to.equal(`${expectedValue}`);
      });
    });
    describe("linePosition.mode.out and offset", () => {
      const thickness = 20;
      const size = 200;
      const offset = 20;
      const wrapper = localFactory({
        [linePositionProp]: `out ${offset}`,
        half,
        size,
        thickness,
        emptyThickness: thickness,
      });
      const fillCircleWrapper = wrapper.find(selector);
      const { circle } = wrapper.vm;

      it("calculates the radius correctly", () => {
        const calculatedOffset = thickness / 2 + offset;
        const expectedRadius = (empty ? circle.emptyRadius.value : circle.radius.value) - calculatedOffset;
        const fillCircleRadius = empty ? circle.emptyFillRadius.value : circle.fillRadius.value;
        expect(fillCircleRadius).to.equal(expectedRadius);
      });

      it("applies the radius to SVG elements correctly", () => {
        const calculatedOffset = thickness / 2 + offset;
        let expectedValue = "";
        const expectedRadius = (empty ? circle.emptyRadius.value : circle.radius.value) - calculatedOffset;
        if (half) {
          expectedValue = ` M ${size / 2 - expectedRadius}, ${size / 2} a ${expectedRadius},${expectedRadius} 0 1,1 ${
            expectedRadius * 2
          },0`;
        } else {
          expectedValue = expectedRadius;
        }
        const value = fillCircleWrapper.element.getAttribute(half ? "d" : "r");
        expect(value).to.equal(`${expectedValue}`);
      });
    });
  });
};

const runTest = (linePositionProp, half = false, empty = false) => {
  const circleClassPrefix = `ep-${half ? "half-" : ""}circle--`;
  const circleClassPostfix = `${empty ? "empty" : "progress"}__fill`;
  const circleSelector = `.${circleClassPrefix}${circleClassPostfix}`;
  linePositionTests(linePositionProp, circleSelector, half, empty);
};

describe("Line Position", () => {
  describe("Circle", () => {
    const half = false;
    describe("#linePosition", () => {
      runTest("linePosition", half, false);
    });
    describe("#emptyLinePosition", () => {
      runTest("emptyLinePosition", half, true);
    });
  });
  describe("Half Circle", () => {
    const half = true;
    describe("#linePosition", () => {
      runTest("linePosition", half, false);
    });
    describe("#emptyLinePosition", () => {
      runTest("emptyLinePosition", half, true);
    });
  });
});
