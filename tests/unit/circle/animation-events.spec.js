// The Safari workaround: `animationstart` and `animationend` on the progress element set and remove
// `ep-animation-playing` (ADR 0015). happy-dom has no animation engine, so the events are dispatched by hand.
import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";

let wrapper;
beforeEach(() => {
  // for the frame of the legend counter, so none is left behind
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"] });
});
afterEach(() => {
  vi.runAllTimers();
  wrapper?.unmount();
  wrapper = undefined;
  vi.useRealTimers();
});

const mountRoot = (props) => {
  wrapper = mount(VueEllipseProgress, {
    props: { progress: 40, animation: "default 0 0", ...props },
    attachTo: document.body,
  });
  return wrapper;
};

const dispatch = async (element, type) => {
  element.dispatchEvent(new Event(type));
  // the class is changed in a `nextTick`, and rendered in the one after
  await nextTick();
  await nextTick();
};

const isPlaying = (element) => element.classList.contains("ep-animation-playing");

describe.each([
  ["full circle", {}, "circle.ep-circle--progress"],
  ["half circle", { half: true }, "path.ep-half-circle--progress"],
])("animation events: %s", (_, props, selector) => {
  it("sets the class on animationstart and removes it on animationend", async () => {
    const element = mountRoot(props).find(selector).element;
    expect(isPlaying(element)).toBe(false);

    for (let run = 0; run < 2; run++) {
      await dispatch(element, "animationstart");
      expect(isPlaying(element)).toBe(true);
      await dispatch(element, "animationend");
      expect(isPlaying(element)).toBe(false);
    }
  });

  it("changes only the circle that received the event", async () => {
    const circles = mountRoot({ ...props, data: [{ progress: 10 }, { progress: 20 }] }).findAll(selector);
    await dispatch(circles[1].element, "animationstart");
    expect(circles.map((circle) => isPlaying(circle.element))).toEqual([false, true]);
  });
});

// v2 means to remove both listeners on unmount, but reads the element from `$refs`, which Vue has already
// emptied when `unmounted` runs, so they are never removed. There is nothing to assert until that is fixed.
it.todo("removes its listeners on unmount");
