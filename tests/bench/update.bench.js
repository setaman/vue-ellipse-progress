// Timings of mounting and updating (ADR 0015 point 4), run with `pnpm bench`. A report, not a gate: compare the
// numbers of two commits on the same machine.
//
// All cases use `animation="default 0 0"`, so no delay and no running counter is part of a measurement.
import { test, expect } from "vite-plus/test";
import { mount, flushPromises } from "@vue/test-utils";
import { h, ref, reactive, nextTick, defineComponent } from "vue";
import VueEllipseProgress from "@/components/VueEllipseProgress.vue";

const animation = "default 0 0";

const instances = (progress) =>
  defineComponent({
    setup: () => () =>
      h(
        "div",
        Array.from({ length: 100 }, (_, i) => h(VueEllipseProgress, { key: i, progress: progress.value, animation })),
      ),
  });

// the legend counter takes one animation frame, run it outside the measurement so that none piles up
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

test("mount 100 instances", async ({ bench }) => {
  const Parent = instances(ref(30));
  let wrapper;
  await bench(
    "mount 100 instances",
    {
      afterEach: async () => {
        await frame();
        wrapper.unmount();
      },
    },
    // async: tinybench calls a plain function once outside the hooks to find out whether it returns a promise
    async () => {
      wrapper = mount(Parent, { attachTo: document.body });
      // the renders that follow the mount (initial state, legend height) are part of mounting
      await flushPromises();
    },
  ).run();
  expect(document.querySelector(".ep-container")).toBeNull();
});

test("update progress on 100 mounted instances", async ({ bench }) => {
  const progress = ref(30);
  const wrapper = mount(instances(progress), { attachTo: document.body });
  await frame();
  await bench("update progress on 100 instances", { afterEach: frame }, async () => {
    progress.value = progress.value === 30 ? 60 : 30;
    await nextTick();
  }).run();
  wrapper.unmount();
});

test("update three circles through a reactive data array", async ({ bench }) => {
  const data = reactive([{ progress: 10 }, { progress: 20 }, { progress: 30 }]);
  const wrapper = mount(VueEllipseProgress, { props: { data, animation }, attachTo: document.body });
  expect(wrapper.findAll(".ep-circle--progress")).toHaveLength(3);
  await frame();
  await bench("update three circles through data", { afterEach: frame }, async () => {
    for (const entry of data) entry.progress = entry.progress >= 50 ? entry.progress - 40 : entry.progress + 40;
    await nextTick();
  }).run();
  wrapper.unmount();
});
