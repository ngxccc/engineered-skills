# Formal Verification Starter Templates

## TLA+ (Safety + Retry / Crash Model)

```tla
---- MODULE JobQueue ----
EXTENDS Naturals, FiniteSets

CONSTANTS Jobs, MaxAttempts

VARIABLES state, attempts

Init ==
  /\ state = [j \in Jobs |-> "queued"]
  /\ attempts = [j \in Jobs |-> 0]

Start(j) ==
  /\ state[j] = "queued"
  /\ attempts[j] < MaxAttempts
  /\ state' = [state EXCEPT ![j] = "running"]
  /\ attempts' = [attempts EXCEPT ![j] = @ + 1]

Complete(j) ==
  /\ state[j] = "running"
  /\ state' = [state EXCEPT ![j] = "done"]
  /\ UNCHANGED attempts

Crash(j) ==
  /\ state[j] = "running"
  /\ state' = [state EXCEPT ![j] = IF attempts[j] < MaxAttempts THEN "queued" ELSE "failed"]
  /\ UNCHANGED attempts

Next == \E j \in Jobs : Start(j) \/ Complete(j) \/ Crash(j)

Spec == Init /\ [][Next]_<<state, attempts>>

BoundedAttempts == \A j \in Jobs : attempts[j] <= MaxAttempts
NoRunningAfterMax == \A j \in Jobs : (attempts[j] = MaxAttempts) => (state[j] /= "queued")
====
```

Matching `JobQueue.cfg`:

```text
SPECIFICATION Spec
CONSTANTS
  Jobs = {"j1", "j2"}
  MaxAttempts = 2
INVARIANTS
  BoundedAttempts
  NoRunningAfterMax
```

Run with TLC:

```bash
java -jar tla2tools.jar -config JobQueue.cfg JobQueue.tla
```

## Lean 4 (Pure Invariant Proof)

```lean
def applyDebit (balance amount : Nat) : Nat :=
  if amount <= balance then balance - amount else balance

theorem debit_never_exceeds_balance (balance amount : Nat) :
    applyDebit balance amount <= balance := by
  unfold applyDebit
  split
  · exact Nat.sub_le balance amount
  · exact Nat.le_refl balance
```

Verify with zero `sorry` allowed:

```bash
lean Debit.lean
```
