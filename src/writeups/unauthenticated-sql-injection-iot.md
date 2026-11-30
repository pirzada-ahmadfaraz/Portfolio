---
title: unauthenticated sql injection on an iot management platform
target: an industrial iot management platform
class: sql injection (blind, time-based)
severity: critical
status: patched
date: 2026-06-07
summary: An admin action endpoint ran raw SQL on a URL parameter and needed no login, so a single unauthenticated request could read anything in the database.
rank: 7
draft: false
---

> Program name, hostname, database names, emails and password hashes are redacted. Everything below reproduces the real finding with those values masked.

## tl;dr

The web dashboard for an industrial IoT platform had a delete-group action that built its SQL query by pasting a URL parameter straight into the statement. The endpoint didn't check for a logged-in session: it only wanted the CSRF token that the public login page hands out for free. That combination meant anyone on the internet could run arbitrary SQL against the production database without an account. I used a time-based blind technique to confirm it and pull out the database name, the database user and the start of a stored password hash, then stopped and reported it.

## why i looked here

Delete endpoints are a good place to start on any dashboard. They tend to be written quickly, they take an ID straight from the client, and developers often assume "you'd need to be logged in to reach this," so the query behind them is an afterthought. The first thing I check on one is whether it's actually gated. Here it wasn't: requesting it with a session cookie that had never logged in still reached the handler. The only thing it insisted on was a CSRF token, and the login page prints one to every anonymous visitor, so that was no barrier at all.

Once I knew the endpoint was reachable, the next question was how the `group_id` value was used. A single quote in that parameter changed the response, which is the classic sign the value is being concatenated into a SQL string rather than bound as a parameter.

## the bug

The endpoint took `group_id` from the query string and dropped it into a statement shaped like this, with no quoting and no prepared-statement binding:

```
SELECT * FROM <groups_table> WHERE group_id = <group_id from the URL>
```

Because the value landed unquoted and unescaped inside the query, anything I put in `group_id` became SQL. The response body itself gave nothing away (it always returned `{"status":"OK"}`), so I used timing as the oracle: a payload that tells the database to sleep for a few seconds only when a condition is true.

## proof of concept (redacted)

The request shape — host and the extracted condition masked:

```http
GET /<delete-group-action>?csrf=<token-from-login-page>&group_id=<id> AND IF((<condition>),SLEEP(4),0)-- - HTTP/1.1
Host: <redacted-iot-platform>
X-Requested-With: XMLHttpRequest
Cookie: <fresh unauthenticated session>
```

The timing made the answer unambiguous:

```
condition TRUE   → response took ~4.2 s   (the database slept)
condition FALSE  → response took ~0.19 s  (baseline)
```

By changing `<condition>` one character at a time and watching which requests were slow, the database answers true/false questions about its own contents. That's enough to read data out byte by byte. I kept the extraction to proof-of-impact values only:

```
database()  →  <redacted>
user()      →  <redacted>@localhost
users[0]    →  email: <redacted>   password: $2y$10$<redacted>  (bcrypt)
```

Proving that a row in a protected table was readable from a request carrying no credentials is what confirms the severity.

## impact

- Full read access to the application database with no account — customer and user records, credentials, device data.
- The same injection point can modify or destroy data, since the endpoint's real job is a delete.
- The exposed row included a bcrypt password hash, which is crackable offline and often reused elsewhere.

## the fix

Reported through responsible disclosure with the redacted request, the timing evidence and the three extracted values as proof.

The fix is two independent changes, and the platform needs both:

1. **Bind the parameter.** Use a prepared statement so `group_id` is data, never SQL. One parameterised query closes the injection regardless of input.
2. **Gate the route.** Put authentication and authorisation middleware in front of the delete action (and every sibling action), so a destructive admin endpoint can't be reached by an anonymous visitor at all.

> **status:** reported and fixed.

## takeaways

A CSRF token is not authentication. It proves a request came from your page; it says nothing about who the user is. Treating "has a CSRF token" as "is allowed in" is how an admin-only action ends up fully public. And a single parameterised query would have made the whole thing a non-event — the injection and the data theft both come down to one string that should have been a bound value.
