# 0019. Two fixes of the legend's count

- Status: Accepted (owner decisions on 2027-01-01)
- Date: 2027-01-01
- Adds to: the list of fixed v2 behaviour in [ADR 0016](0016-behaviour-changes-of-the-redesign.md), point 3.
  Nothing of ADR 0016 is replaced.

## Context

Two faults of v2 in the count of the legend were found after ADR 0016 was approved, so they are not on its list.
The values of a count are visible: in the legend and in the `counterTick` of the default slot and of
`legendFormatter`.

1. **A value that changes during the initial delay counts twice.** The counter waits for the delay of the
   `animation` before its first count. A legend value (`legend`, else `progress`) that changes during that wait
   starts a count at once, and the waiting timer starts a second one when the delay is over. The two counts add
   up. From `50` to `60` with `animation="default 500 1000"` the legend reaches `60`, runs on to about `118` and
   jumps back to `60`. Found in PR 4.5.
2. **A count over `0.1` or less never arrives.** The count asks for the next frame only while the difference
   between the start and the new value is above `0.1`, and it writes the new value only when the duration is
   over. For a smaller difference it takes one step and stops. `:legend="0.05"` shows `0.00`, and a change from
   `1.00` to `1.05` stays at `1.00`. Only a duration of `0` is not affected. Found in the review of PR 4.6: the
   first fix removes the second count, which had carried such a value to its end by accident.

## Decision

1. The watcher of the value clears the waiting timer before it starts its count. The legend counts once, at
   once, to the new value.
2. When the count does not ask for another frame, it writes the new value. A difference of `0.1` or less is
   shown at once, without a count, as v2 does for a duration of `0`.

Each is one change in `useCounter()`.

## Consequences

- The legend no longer overshoots, and a default slot or a `legendFormatter` no longer sees the ticks of the
  second count.
- The count to a value that changes during the delay still starts at once and does not wait for the rest of the
  delay, as in v2.
- Small values and small changes are shown. They are not animated: the threshold of v2 stays.
- The migration guide has an entry for each, and the commits are marked as breaking like the fixes of ADR 0016.

## Alternatives considered

- **Keep both as in v2.** The overshoot and the missing value are visible and no application can want them.
- **Let a value that changes during the delay wait for the rest of the delay.** Closer to what the delay says,
  but it changes when the count starts for every application that updates a value early. Not needed to remove
  the fault.
- **Animate small differences too** (drop the threshold). A count over `0.05` with two decimals has five steps
  to show in a second. It would change the ticks of every count that ends within `0.1`, for no visible gain.
