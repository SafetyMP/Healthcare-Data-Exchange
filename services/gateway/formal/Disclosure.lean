import Lean

namespace Disclosure

/-- The gateway projects a resource to fields which its policy decision names.
    A denial or a missing field manifest stops the read before the FHIR request. -/
def release (allow : Bool) (manifest source : List String) : Option (List String) :=
  if allow && !manifest.isEmpty then some (source.filter manifest.contains) else none

theorem released_iff {allow : Bool} {manifest source output : List String}
    (h : release allow manifest source = some output) (field : String) :
    field ∈ output ↔ field ∈ source ∧ field ∈ manifest := by
  unfold release at h
  split at h
  · cases h
    simp
  · contradiction

theorem no_manifest (allow : Bool) (source : List String) : release allow [] source = none := by
  simp [release]
theorem denied (manifest source : List String) : release false manifest source = none := by
  simp [release]

def subsets : List String → List (List String)
  | [] => [[]]
  | field :: rest =>
    let tails := subsets rest
    tails ++ tails.map (field :: ·)

/-- A null manifest exercises omission in the JSON policy response. Other cases
    include explicit empty, duplicate, absent and present field names. -/
structure Case where
  allow : Bool
  manifest : Option (List String)
  status : Nat
  fields : Option (List String)
  deriving Lean.ToJson

def source := ["resourceType", "id", "name", "gender"]
def vectors : List Case :=
  [false, true].flatMap fun allow =>
    let manifests := [none] ++ (subsets (source ++ ["missing"])).map some ++ [some ["id", "id"]]
    manifests.map fun manifest =>
      let fields := release allow (manifest.getD []) source
      let status := if !allow then 403 else if fields.isSome then 200 else 502
      ⟨allow, manifest, status, fields⟩

end Disclosure

def main : IO Unit := IO.println (Lean.toJson Disclosure.vectors).compress
