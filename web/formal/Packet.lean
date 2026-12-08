import Lean

namespace Packet

def identifiers := ["id", "resourceType"]
def research := identifiers ++ ["birthDate"]
def treatment := identifiers ++ ["name", "birthDate", "gender"]
def derivative := identifiers ++ ["name"]

def project (proposed allowed : List String) : List String :=
  if proposed.all (fun field => allowed.contains field) then proposed else []

theorem released_field_allowed {proposed allowed : List String} {field : String}
    (released : field ∈ project proposed allowed) : field ∈ allowed := by
  unfold project at released
  split at released
  next h => simpa using (List.all_eq_true.mp h field released)
  next => simp at released

theorem all_or_nothing (proposed allowed : List String) :
    project proposed allowed = proposed ∨ project proposed allowed = [] := by
  unfold project
  split <;> simp

def selections : List String → List (List String)
  | [] => [[]]
  | f :: rest =>
    let choices := selections rest
    choices ++ choices.map (f :: ·)

def vectors : List Lean.Json :=
  let choices := selections ((research ++ treatment ++ derivative ++ identifiers).eraseDups)
  choices.flatMap fun proposed =>
    choices.map fun allowed =>
      Lean.Json.arr #[Lean.toJson proposed, Lean.toJson allowed, Lean.toJson (project proposed allowed)]

end Packet

def main (args : List String) : IO Unit := do
  if args == ["--vectors"] then
    IO.println (Lean.toJson Packet.vectors).compress
  else
    let plans := Lean.Json.mkObj [
      ("identifiers", Lean.toJson Packet.identifiers),
      ("requested", Lean.Json.mkObj [("research", Lean.toJson Packet.research),
        ("treatment", Lean.toJson Packet.treatment), ("derivative", Lean.toJson Packet.derivative)])]
    IO.println plans.pretty
