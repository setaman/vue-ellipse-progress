import { defineComponent } from "vue";
import type { PropType } from "vue";
import { emptyRadius, fillRadius, radius } from "@/components/Circle/radiusCalculation";
import { isValidNumber } from "@/utils";
import type { VeProgressGradient } from "@/types";
import type { CircleMixinHost, CircleStyles, ParsedCircleOptions, ParsedDashParts } from "../internal";

const wait = (ms = 400) => new Promise<void>((resolve) => setTimeout(() => resolve(), ms));

export default defineComponent({
  name: "CircleMixin",
  props: {
    options: {
      type: Object as PropType<ParsedCircleOptions>,
      required: true,
    },
  },
  data: () => ({
    isInitialized: false,
    isAnimationPlaying: false,
  }),
  computed: {
    progress() {
      // phase 4: `progress` is a number, parse it once in the options parser instead of coercing here
      return parseFloat((this.options.progress || 0) as unknown as string);
    },

    progressOffset() {
      return this.calculateProgressOffset((this as unknown as CircleMixinHost).circumference);
    },

    radius() {
      return radius(this.options);
    },
    fillRadius() {
      return fillRadius(this.options.linePosition, this.options.thickness, this.radius);
    },
    emptyRadius() {
      return emptyRadius(this.options);
    },
    emptyFillRadius() {
      return fillRadius(this.options.emptyLinePosition, this.options.emptyThickness, this.emptyRadius);
    },

    dataIsAvailable() {
      return isValidNumber(this.progress) && !this.options.noData;
    },

    animationClass() {
      return [
        this.isAnimationPlaying && "ep-animation-playing",
        `animation__${
          !this.options.loading && this.dataIsAvailable && this.isInitialized ? this.options.animation.type : "none"
        }`,
      ];
    },
    animationDuration() {
      return `${this.options.animation.duration}ms`;
    },

    color(): string {
      return Array.isArray((this.options.color as VeProgressGradient).colors)
        ? `url(#ep-progress-gradient-${this.options.uid})`
        : (this.options.color as string);
    },
    emptyColor(): string {
      return Array.isArray((this.options.emptyColor as VeProgressGradient).colors)
        ? `url(#ep-empty-gradient-${this.options.uid})`
        : (this.options.emptyColor as string);
    },
    colorFill(): string {
      return Array.isArray((this.options.colorFill as VeProgressGradient).colors)
        ? `url(#ep-progress-fill-gradient-${this.options.uid})`
        : (this.options.colorFill as string);
    },
    emptyColorFill(): string {
      return Array.isArray((this.options.emptyColorFill as VeProgressGradient).colors)
        ? `url(#ep-empty-fill-gradient-${this.options.uid})`
        : (this.options.emptyColorFill as string);
    },

    angle(): number {
      // phase 4: `angle` can be a string (`"45"`), parse it to a number in the options parser
      return isValidNumber(this.options.angle) ? (this.options.angle as number) : -90;
    },

    transformOrigin() {
      return "50% 50%";
    },

    emptyDasharray(): string {
      if (!(this.options.dash as ParsedDashParts).count || !(this.options.dash as ParsedDashParts).spacing) {
        // phase 4: this is an object for a strict dash whose count or spacing is zero or not a number, return a string
        return this.options.dash as string;
      }
      return `${2 * Math.PI * this.emptyRadius * this.getDashPercent()},
              ${2 * Math.PI * this.emptyRadius * this.getDashSpacingPercent()}`.trim();
    },

    strokeDashOffset() {
      return this.dataIsAvailable && !this.options.loading && this.isInitialized
        ? this.progressOffset
        : (this as unknown as CircleMixinHost).circumference;
    },

    styles(): CircleStyles {
      return {
        transition: `${this.animationDuration}, opacity 0.3s`,
        strokeDashoffset: this.strokeDashOffset,
        transitionTimingFunction: "ease-in-out",
        transformOrigin: this.transformOrigin,
        opacity: this.options.loading || !this.dataIsAvailable ? 0 : 1,
        "--ep-circumference": (this as unknown as CircleMixinHost).circumference,
        "--ep-negative-circumference": this.getNegativeCircumference(),
        "--ep-double-circumference": this.getDoubleCircumference(),
        "--ep-stroke-offset": this.progressOffset,
        "--ep-loop-stroke-offset": this.getLoopOffset(),
        "--ep-bounce-out-stroke-offset": this.getBounceOutOffset(),
        "--ep-bounce-in-stroke-offset": this.getBounceInOffset(),
        "--ep-reverse-stroke-offset": this.getReverseOffset(),
        "--ep-loading-stroke-offset": (this as unknown as CircleMixinHost).circumference * 0.2,
        "animation-duration": this.animationDuration,
      };
    },

    isLoading() {
      return (this.options.determinate || this.options.loading) && this.dataIsAvailable;
    },
  },
  methods: {
    calculateProgressOffset(pathLength: number) {
      const offset = pathLength - (this.progress / 100) * pathLength;
      if (Math.abs(pathLength - offset) < 1) return pathLength - 0.5;
      return offset;
    },
    getDashSpacingPercent() {
      return (this.options.dash as ParsedDashParts).spacing / (this.options.dash as ParsedDashParts).count;
    },
    getDashPercent() {
      return (1 - (this.options.dash as ParsedDashParts).spacing) / (this.options.dash as ParsedDashParts).count;
    },
    /* Animations helper Methods */
    getNegativeCircumference() {
      return (this as unknown as CircleMixinHost).circumference * -1;
    },
    getDoubleCircumference() {
      return (this as unknown as CircleMixinHost).circumference * 2;
    },
    getLoopOffset() {
      return (
        this.getNegativeCircumference() - ((this as unknown as CircleMixinHost).circumference - this.progressOffset)
      );
    },
    getReverseOffset() {
      return this.getDoubleCircumference() + this.progressOffset;
    },
    getBounceOutOffset() {
      return this.progressOffset < 100 ? 0 : this.progressOffset - 100;
    },
    getBounceInOffset() {
      return (this as unknown as CircleMixinHost).circumference - this.progressOffset < 100
        ? this.progressOffset
        : this.progressOffset + 100;
    },
    toggleIsAnimationPlaying() {
      this.$nextTick(() => {
        this.isAnimationPlaying = !this.isAnimationPlaying;
      });
    },
  },
  async mounted() {
    const circle = this.$refs.circleProgress as Element | undefined;
    if (circle) {
      // this is only required for older MacOS/IOS versions and Safari. On Apple system the transition is triggered
      // right after initial animation causing the progress line rendered twice. So we track animation state to
      // add/remove CSS transition properties
      circle.addEventListener("animationstart", this.toggleIsAnimationPlaying, false);
      circle.addEventListener("animationend", this.toggleIsAnimationPlaying, false);
    }
    if (this.options.animation.delay && !this.options.loading) {
      // await initial delay before applying animations
      await wait(this.options.animation.delay);
    }
    this.isInitialized = true;
  },
  unmounted() {
    const circle = this.$refs.circleProgress as Element | undefined;
    if (circle) {
      circle.removeEventListener("animationstart", this.toggleIsAnimationPlaying, false);
      circle.removeEventListener("animationend", this.toggleIsAnimationPlaying, false);
    }
  },
});
