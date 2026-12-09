import Lean

namespace Consent

inductive Release where
  | denied | patient | identifiers
  deriving BEq, DecidableEq

/-- The grant is the selected subject/purpose entry at decision time. Only
    an explicit true authorizes. A derivative exception still requires it. -/
def decideRead (grant : Option Bool) (xp residency exception : Bool) : Release :=
  if grant != some true || !xp then .denied
  else if exception then .identifiers
  else if residency then .patient else .denied

theorem release_iff (grant : Option Bool) (xp residency exception : Bool) :
    decideRead grant xp residency exception ≠ .denied ↔
      grant = some true ∧ xp = true ∧ (residency = true ∨ exception = true) := by
  cases grant with
  | none => simp [decideRead]
  | some b => cases b <;> cases xp <;> cases residency <;> cases exception <;> decide

theorem exception_limited (grant : Option Bool) (xp residency : Bool) :
    decideRead grant xp residency true ≠ .patient := by
  simp [decideRead]
  split <;> decide

def fields : Release → List String
  | .denied => []
  | .identifiers => ["id", "resourceType"]
  | .patient => ["id", "resourceType", "name", "birthDate", "gender"]

open Lean in
def casesFor (purpose : String) : List Json := Id.run do
  let mut cases := []
  let obj := Json.mkObj
  let other := obj [("other-purpose", toJson true)]
  for (label, value, grant) in [
      ("granted", some (toJson true), some true), ("revoked", some (toJson false), some false),
      ("string", some (toJson "true"), none), ("no-purpose", none, none),
      ("no-subject", none, none)] do
    let entry := value.elim other fun v => other.setObjVal! purpose v
    let consent := obj ([("other-subject", obj [(purpose, toJson true)])] ++
      (if label == "no-subject" then [] else [("requested-subject", entry)]))
    for (home, requester, cross, permitted, residency) in [
        ("eu-home", "eu-home", false, false, true), ("eu-home", "eu-visiting", false, false, true),
        ("us-home", "us-visiting", false, false, true), ("eu-home", "us-visiting", true, false, false),
        ("eu-home", "us-visiting", true, true, false)] do
      for (xp, valid) in [(none, true), (some "", true), (some "T-TREAT", true),
          (some "T-IAS", true), (some "T-HCO", true), (some "unrecognized", false)] do
        let request := obj ([("subject_id", toJson "requested-subject"), ("purpose", toJson purpose),
          ("home_jurisdiction", toJson home), ("requester_jurisdiction", toJson requester),
          ("cross_bloc", toJson cross), ("cross_bloc_permitted", toJson permitted)] ++
          xp.toList.map fun code => ("tefca_xp", toJson code))
        let release := decideRead grant valid residency (cross && permitted && purpose == "derivative")
        let name := String.intercalate "/" [purpose, label, home, requester, toString permitted, toString xp]
        cases := obj [("name", toJson name), ("request", request), ("consent", consent),
          ("allow", toJson (release != .denied)), ("fields", toJson (fields release))] :: cases
  return cases.reverse

end Consent

def main : IO Unit := do
  let cases := ["research", "treatment", "derivative"].flatMap Consent.casesFor
  IO.println (Lean.toJson cases).compress
