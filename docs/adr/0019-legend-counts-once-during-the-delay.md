# 0019. The legend counts once when its value changes during the initial delay

- Status: Accepted (owner decision on 2027-01-01)
- Date: 2027-01-01
- Adds to: the list of fixed v2 behaviour in [ADR 0016](0016-behaviour-changes-of-the-redesign.md), point 3.
  Nothing of ADR 0016 is replaced.

## Context

The counter of the legend waits for the delay of the `animation` before its first count. PR 4.5 moved the count
into `useCounter()` without changing it and found a fault of v2 on the way: a legend value (`legend`, else
`progress`) that changes during that wait starts a count at once, and the waiting timer starts a second one when
the delay is over. The two counts add up. From `50` to `60` with `animation="default 500 1000"` the legend
reaches `60`, runs on to about `118` and jumps back to `60`.

The fault is not on the list of ADR 0016, which was approved before it was found, and the values of a count are
visible: in the legend and in the `counterTick` of the default slot and of `legendFormatter`.

## Decision

The watcher of the value clears the waiting timer before it starts its count. The legend counts once, at once,
to the new value. It is one line in `useCounter()`.

## Consequences

- The legend no longer overshoots. A default slot or a `legendFormatter` no longer sees the ticks of the second
  count.
- The count to a value that changes during the delay still starts at once and does not wait for the rest of the
  delay, as in v2.
- The migration guide has an entry, and the commit is marked as breaking like the fixes of ADR 0016.

## Alternatives considered

- **Keep it as in v2.** The overshoot is visible and no application can want it.
- **Let the changed value wait for the rest of the delay.** Closer to what the delay says, but it changes when
  the count starts for every application that updates a value early. Not needed to remove the fault.
