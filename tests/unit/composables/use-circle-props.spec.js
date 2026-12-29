import { describe, it, expect, afterEach } from "vite-plus/test";
import { computed, effectScope, reactive, shallowReactive } from "vue";
import { useCircleProps } from "@/components/Circle/useCircleProps";

let scope;
afterEach(() => scope.stop());

// the root's props object is shallow reactive, `data` is as reactive as the application made it
const setup = (props) => {
  const rootProps = shallowReactive({ progress: 50, color: "blue", data: [], ...props });
  scope = effectScope();
  const circles = scope.run(() =>
    Array.from({ length: Math.max(rootProps.data.length, 1) }, (_, index) => useCircleProps({ rootProps, index })),
  );
  return { rootProps, circles };
};

// one `progress` reader per circle, `runs` counts how often each one was evaluated
const readProgress = (circles) => {
  const runs = circles.map(() => 0);
  const readers = scope.run(() =>
    circles.map((circleProps, i) =>
      computed(() => {
        runs[i]++;
        return circleProps.progress;
      }),
    ),
  );
  const read = () => readers.map((reader) => reader.value);
  read();
  return { runs, read };
};

describe("useCircleProps", () => {
  it("is the root props without data", () => {
    const { rootProps, circles } = setup();
    expect(circles[0]).toEqual({ progress: 50, color: "blue", data: [] });
    rootProps.color = "red";
    expect(circles[0].color).toBe("red");
  });

  it("applies the entry over the root, also with the value undefined", () => {
    const { circles } = setup({ data: [{ progress: 10 }, { color: undefined }] });
    expect([circles[0].progress, circles[0].color]).toEqual([10, "blue"]);
    expect([circles[1].progress, circles[1].color]).toEqual([50, undefined]);
    expect("color" in circles[1]).toBe(true);
  });

  it("ignores data with a single entry", () => {
    const { circles } = setup({ data: [{ progress: 10 }] });
    expect(circles[0].progress).toBe(50);
  });

  it("notifies only the circle whose entry changed in place", () => {
    const { rootProps, circles } = setup({ data: reactive([{ progress: 10 }, { progress: 20 }]) });
    const { runs, read } = readProgress(circles);
    rootProps.data[1].progress = 30;
    expect(read()).toEqual([10, 30]);
    expect(runs).toEqual([1, 2]);
  });

  it("notifies nothing when data is replaced by equal values", () => {
    const { rootProps, circles } = setup({ data: [{ progress: 10 }, { progress: 20 }] });
    const { runs, read } = readProgress(circles);
    rootProps.data = [{ progress: 10 }, { progress: 20 }];
    expect(read()).toEqual([10, 20]);
    expect(runs).toEqual([1, 1]);
  });

  it("follows a key that the entry gains, sets to undefined and deletes", () => {
    const { rootProps, circles } = setup({ data: reactive([{}, {}]) });
    const { runs, read } = readProgress(circles);
    rootProps.data[0].progress = 10;
    expect(read()).toEqual([10, 50]);
    rootProps.data[0].progress = undefined;
    expect(read()).toEqual([undefined, 50]);
    delete rootProps.data[0].progress;
    expect(read()).toEqual([50, 50]);
    expect(runs).toEqual([4, 1]);
  });

  it("removes a key that only an earlier entry had", () => {
    const { rootProps, circles } = setup({ data: reactive([{ own: 1 }, {}]) });
    const own = scope.run(() => computed(() => circles[0].own));
    expect(own.value).toBe(1);
    delete rootProps.data[0].own;
    expect(own.value).toBeUndefined();
    expect("own" in circles[0]).toBe(false);
  });

  it("falls back to the root when the entry goes away", () => {
    const { rootProps, circles } = setup({ data: [{ progress: 10, own: 1 }, {}] });
    rootProps.data = [];
    expect(circles[0].progress).toBe(50);
    expect("own" in circles[0]).toBe(false);
  });

  it("passes a root change only to circles without an own value", () => {
    const { rootProps, circles } = setup({ data: [{ progress: 10 }, {}] });
    const { runs, read } = readProgress(circles);
    rootProps.progress = 70;
    expect(read()).toEqual([10, 70]);
    expect(runs).toEqual([1, 2]);
  });
});
