import { describe, it, expect } from "vite-plus/test";
import { mount } from "@vue/test-utils";
import Circle from "@/components/Circle/Circle.vue";
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";
import { dotParser, calcThickness } from "@/components/optionsParser";
import { mountCircle, setCircleProps } from "@/../tests/helper";

const randomNumberInRange = (min = 0, max = 10) => Math.floor(Math.random() * (max - min + 1)) + min;

describe("[ Circle.vue | HalfCircle.vue ]", () => {
  describe("#progress", () => {
    let progress = 60;
    const size = 200;
    const thickness = 4;

    const wrapper = mountCircle({
      size,
      progress,
      thickness,
      emptyThickness: thickness,
      animation: "default 0 0",
    });
    it("calculates the progress circle stroke offset correctly", () => {
      const radius = size / 2 - thickness / 2;
      const circumference = radius * 2 * Math.PI;
      const expectedOffset = circumference - (progress / 100) * circumference;

      expect(wrapper.vm.circle.progressOffset.value).to.equal(expectedOffset);
    });
    it("calculates the negative progress circle stroke offset correctly", async () => {
      progress = -50;
      await setCircleProps(wrapper, { progress });
      const radius = size / 2 - thickness / 2;
      const circumference = radius * 2 * Math.PI;
      const expectedOffset = circumference - (progress / 100) * circumference;

      expect(wrapper.vm.circle.progressOffset.value).to.equal(expectedOffset);
    });
    it("applies the progress offset to circle SVG stroke", () => {
      const radius = size / 2 - thickness / 2;
      const circumference = radius * 2 * Math.PI;
      const expectedOffset = circumference - (progress / 100) * circumference;
      const circleWrapper = wrapper.find(".ep-circle--progress");

      expect(circleWrapper.element.style.strokeDashoffset).to.equal(`${expectedOffset}`);
    });
    it("lets progress circle visible for -1 < progress < 1", async () => {
      progress = 0;
      await setCircleProps(wrapper, { progress, half: true });
      const radius = size / 2 - thickness / 2;
      // with `half` the container renders the half circle
      const circumference = (radius * 2 * Math.PI) / 2;

      expect(circumference - wrapper.vm.circle.progressOffset.value).to.be.above(0);
    });
  });
  describe("#size", () => {
    it("calculates and sets the position of the circles correctly", () => {
      const progress = 60;
      const size = 200;
      const position = 200 / 2;

      const wrapper = mountCircle({
        progress,
        size,
      });

      const circleProgressWrapper = wrapper.find("circle.ep-circle--progress");
      const circleEmptyWrapper = wrapper.find("circle.ep-circle--empty");

      expect(wrapper.findComponent(Circle).vm.position).to.equal(position);

      expect(circleProgressWrapper.element.getAttribute("cx")).to.equal(`${position}`);
      expect(circleProgressWrapper.element.getAttribute("cy")).to.equal(`${position}`);

      expect(circleEmptyWrapper.element.getAttribute("cx")).to.equal(`${position}`);
      expect(circleEmptyWrapper.element.getAttribute("cy")).to.equal(`${position}`);
    });
    it("calculates the circumference of the progress circles correctly", () => {
      const progress = 60;
      const size = 200;
      const thickness = 4;
      const radius = size / 2 - thickness / 2;
      const circumference = radius * 2 * Math.PI;

      const wrapper = mountCircle({
        size,
        progress,
        thickness,
        emptyThickness: thickness,
      });

      expect(wrapper.findComponent(Circle).vm.circumference).to.equal(circumference);
    });
  });
  describe("#half", () => {
    const progress = 50;
    const size = 200;
    const thickness = 10;

    const wrapper = mountCircle({
      progress,
      thickness,
      size,
      half: true,
      animation: "default 0 0",
    });

    const radius = size / 2 - thickness / 2;
    const position = size / 2 - radius;
    const expectedPath = ` M ${position}, ${size / 2} a ${radius},${radius} 0 1,1 ${radius * 2},0`;

    const circleProgressWrapper = wrapper.find(".ep-half-circle--progress.ep-circle--progress");
    const circleEmptyWrapper = wrapper.find(".ep-half-circle--empty");

    it("renders half progress circle SVG path", () => {
      expect(wrapper.find("path.ep-half-circle--progress.ep-circle--progress").exists()).to.be.true;
    });
    it("renders half empty circle SVG path", () => {
      expect(wrapper.find("path.ep-half-circle--empty").exists()).to.be.true;
    });

    it("calculates and sets the position of the half circles correctly", () => {
      expect(circleProgressWrapper.element.getAttribute("d")).to.equal(`${expectedPath}`);
      expect(circleEmptyWrapper.element.getAttribute("d")).to.equal(`${expectedPath}`);
    });
    it("calculates the progress circle stroke offset correctly", async () => {
      const circumference = (radius * 2 * Math.PI) / 2;
      const expectedOffset = circumference - (progress / 100) * circumference;
      expect(circleProgressWrapper.element.style.strokeDashoffset).to.equal(`${expectedOffset}`);
    });
  });
  describe("#dash", () => {
    it("applies the #dash value as string correctly", () => {
      const dash = "10 10";
      const wrapper = mountCircle({
        progress: 50,
        dash,
      });

      const circleEmptyWrapper = wrapper.find("circle.ep-circle--empty");
      expect(circleEmptyWrapper.element.getAttribute("stroke-dasharray")).to.equal(`${dash}`);
    });
    it("draws no dashes for a strict dash without a spacing", () => {
      const empty = mountCircle({ dash: "strict 10" }).find("circle.ep-circle--empty");
      expect(empty.element.hasAttribute("stroke-dasharray")).to.equal(false);
    });
  });
  describe("#noData", () => {
    const progress = 60;
    const size = 200;
    const thickness = 10;

    const wrapper = mountCircle({ noData: true, progress, size });
    const circleProgressWrapper = wrapper.find("circle.ep-circle--progress");
    const circleEmptyWrapper = wrapper.find("circle.ep-circle--empty");

    it("sets the stroke dash offset to circumference value", () => {
      const radius = size / 2 - thickness / 2;
      const circumference = radius * 2 * Math.PI;

      expect(circleProgressWrapper.element.style.strokeDashoffset).to.equal(`${circumference}`);
    });
    it("adds .ep-circle--nodata class to empty circle", () => {
      expect(circleEmptyWrapper.classes()).to.include("ep-circle--nodata");
    });
    it("resets the progress circle animation class", () => {
      expect(circleProgressWrapper.classes()).to.not.include("animation__default");
    });
    it("applies 0 opacity to progress circle", () => {
      expect(circleProgressWrapper.element.style.opacity).to.equal("0");
    });
  });
  describe("#loading", () => {
    const size = 200;
    const thickness = 10;

    const wrapper = mountCircle({ loading: true });

    const circleProgressWrapper = wrapper.find("circle.ep-circle--progress");

    it("sets the stroke dash offset to circumference value", () => {
      const radius = size / 2 - thickness / 2;
      const circumference = radius * 2 * Math.PI;

      expect(circleProgressWrapper.element.style.strokeDashoffset).to.equal(`${circumference}`);
    });
    it("applies 0 opacity to progress circle", () => {
      expect(circleProgressWrapper.element.style.opacity).to.equal("0");
    });
    it("applies default 0.55 opacity to loading circle container", () => {
      const determinateCircleWrapper = wrapper.find(".ep-circle--loader__container");
      expect(determinateCircleWrapper.element.style.opacity).to.equal("0.55");
    });
    it("renders the loading circle", () => {
      expect(wrapper.find(".ep-circle--loader").exists()).to.be.true;
    });
    it("loader circle has the loading animation class", () => {
      expect(wrapper.find(".animation__loading").exists()).to.be.true;
    });
  });
  describe("#determinate", () => {
    const wrapper = mountCircle({ determinate: true });

    it("loader circle has the loading animation class", () => {
      expect(wrapper.find(".animation__loading").exists()).to.be.true;
    });
    it("renders the loading circle", () => {
      expect(wrapper.find(".ep-circle--loader").exists()).to.be.true;
    });
    it("applies default 0.55 opacity to loading circle container", () => {
      const determinateCircleWrapper = wrapper.find(".ep-circle--loader__container");
      expect(determinateCircleWrapper.element.style.opacity).to.equal("0.55");
    });
  });
  describe("#angle", () => {
    const wrapper = mountCircle({ progress: 50 });
    const circleWrapper = wrapper.findComponent(Circle);
    it("sets the rotation of the svg container to default, if not defined", () => {
      expect(circleWrapper.element.style.transform).to.equal("rotate(-90deg)");
    });
    it("sets the rotation of the svg container correctly", async () => {
      const angle = 80;
      await setCircleProps(wrapper, { angle });
      expect(circleWrapper.element.style.transform).to.equal(`rotate(${angle}deg)`);
    });
    it("sets @0 value as the rotation of the svg container correctly", async () => {
      const angle = 0;
      await setCircleProps(wrapper, { angle });
      expect(circleWrapper.element.style.transform).to.equal(`rotate(${angle}deg)`);
    });
    it("rotates by the number of a string value", async () => {
      await setCircleProps(wrapper, { angle: "45deg" });
      expect(circleWrapper.element.style.transform).to.equal("rotate(45deg)");
    });
  });
  describe("#data", () => {
    const size = 600;
    const globalThickness = 5;
    const globalGap = 5;
    const globalDot = dotParser("2%", size);

    const data = [];
    // generate random test data
    for (let n = 0; n < 6; n++) {
      data.push({
        progress: 25,
        gap: randomNumberInRange(),
        thickness: randomNumberInRange(),
      });
    }
    // some special cases
    data.push({ progress: 50, thickness: 5 });
    data.push({ progress: 50, thickness: "2%", dot: 0 });
    data.push({ progress: 50, thickness: "4%", gap: 3 });
    data.push({ progress: 50, thickness: "4%", gap: 3, dot: 5 });
    data.push({ progress: 50, thickness: "0%", gap: 3, dot: "5% red" });
    data.push({ progress: 50, thickness: 6, gap: 5, dot: "5 red" });
    data.push({ progress: 50, gap: 5 });
    data.push({ progress: 50, gap: 0 });
    data.push({ progress: 50 });

    const wrapper = mount(VueEllipseProgress, {
      props: {
        data,
        gap: globalGap,
        thickness: globalThickness,
        size,
        dot: globalDot,
      },
    });
    const circleWrappers = wrapper.findAllComponents(Circle);

    for (let i = 0; i < data.length; i++) {
      const circleData = data[i];
      it(`calculates the radius of circle #${i} correctly
        #thickness ${circleData.thickness} | #gap ${circleData.gap} | #dot ${circleData.dot} `, () => {
        const circleGap = circleData.gap !== undefined ? circleData.gap : globalGap;
        const circleThickness = calcThickness(
          circleData.thickness !== undefined ? circleData.thickness : globalThickness,
          size,
        );
        const circleDot = dotParser(circleData.dot !== undefined ? circleData.dot : globalDot, size).size;

        let radius;
        const baseRadius = size / 2 - Math.max(circleThickness, circleDot) / 2;
        if (i > 0) {
          const previousCirclesData = data.filter((props, index) => index < i);
          const previousCirclesThickness = previousCirclesData
            .map(({ gap, thickness, dot }, n) => {
              const g = gap !== undefined ? gap : globalGap;
              const t = calcThickness(thickness !== undefined ? thickness : globalThickness, size);
              const d = dotParser(dot !== undefined ? dot : globalDot, size).size;
              const thicknessWithDot = Math.max(t, d);
              return n > 0 ? g + thicknessWithDot : thicknessWithDot;
            })
            .reduce((acc, current) => acc + current);

          radius = baseRadius - (previousCirclesThickness + circleGap);
        } else {
          radius = baseRadius;
        }
        const circleProgressWrapper = circleWrappers[i].find("circle.ep-circle--progress");
        const circleEmptyWrapper = circleWrappers[i].find("circle.ep-circle--empty");
        expect(circleProgressWrapper.element.getAttribute("r")).to.equal(`${radius}`);
        expect(circleEmptyWrapper.element.getAttribute("r")).to.equal(`${radius}`);
      });
    }
  });
});
