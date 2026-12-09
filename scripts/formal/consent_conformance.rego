package chex_conformance

# Run the deployable canonical rule against the request and the external data
# independently. Missing decision properties also make the comparison fail.
agrees(c) {
	decision := data.chex.authz with input as c.request with data.consent as c.consent
	decision.allow == c.allow
	decision.min_necessary_fields == c.fields
}

failed_cases := [c.name | c := input[_]; not agrees(c)] {
	count(input) == 450
	count({name | name := input[_].name}) == count(input)
}
