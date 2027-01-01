# Crystocraft one-minute scheduler comparison

[WordPress status](WORDPRESS-STATUS-20270101.md) · [Session record and recovery](../docs/reviews/WORDPRESS-SESSION-20270101.md)

All report times use Hong Kong time. The measurement covers the production website on the European VPS. No scheduled storefront visits, test checkouts, enforcement, CMS writes, PHP changes, service restarts or changes to the publishing hold are required.

| Period | Start inclusive | End exclusive | Purpose |
| --- | --- | --- | --- |
| Historical www logs | 30 Dec 2026 11:33:28 | 1 Jan 2027 11:33:28 | 48 hours requested for comparison, flag gaps |
| Historical resource samples | 30 Dec 21:14 | 1 Jan 11:33 | 2,299 complete minutes, no deployment minute |
| Transition | 1 Jan 11:33:28 | 1 Jan 11:50 | First boot, old lock expiry and QA. Report separately |
| New observation | 1 Jan 11:50 | 3 Jan 11:50 | Epoch 1798775400 through 1798948200 exclusive, target 2,880 minutes |

## Collection

The original VPS study ends on 1 January at 21:14. During the overlap the second observer reuses the first study’s minute samples. Once the original study ends, the second observer samples the same metrics every minute under its own lock and stops at the deadline. A server restart or a terminated process can leave gaps. Both observers operate independently of the laptop.

The authorised workstation checks the results every two hours while available. Use the private read-only collector and preserve each snapshot. Compare the latest complete snapshot without summing overlapping downloads. Daily compressed logs take precedence over overlapping records in the current file. Parse time offsets on each line and check the year-end rotation. Retain raw access logs on the host.

The first capture covered 20 successful starts. Refer to the session record for the provisional baseline. If the final access log is still missing at the first check after 3 January 15:50 HKT, report incomplete coverage and the last available timestamp. Do not extend sampling. Keep the separate OPcache follow-up independent.

## Interpretation and recovery

- Verify the server identity, observer lock, sample age, original deadline and file hashes against the private runbook. Distinguish a stopped observer from a stalled WordPress scheduler. Resume only the interrupted observer before its original cutoff. Never trigger a second production job as a test.
- Report sustained saturation, 503 clusters, missing samples and unhealthy runs promptly. Record any gaps and changes to the PHP pool.
- Compare minutes with both resource and request data at the same Hong Kong clock time two days apart. Include separate resource and HTTP comparisons to show different coverage. Use the full available windows as context. Report the 30 Dec 14:00–14:46 gap and all missing or partial hours. Distinguish no requests from a known zero-error period. End-of-file delay is normal. Do not turn missing samples or missing logs into zeros.
- Report 503s and 504s separately, per 10,000 requests and by incident. The shopping-path heuristic misses some translated routes. Requests are not unique customers. Web cron counts include explicit calls. A WordPress user agent alone does not establish who sent the request. The 12-second maximum uses logged seconds. The recorded CLI ticks, WooCommerce queue hook invocations and actual business callbacks count different things. Flag overlaps, errors, duplicate or missing calendar minutes and stale heartbeats. Inspect due work separately. The deployment-time load check covers only the first 30 minutes.
- CPU is mean occupied cores between samples 30–90 seconds apart. Load is the one-minute OS load. Process counts include idle workers. Detailed active/queue samples are skipped during high pressure and can include the status check. Treat observed cap increments as a lower bound and segment by pool start. Flag cache changes, deployment work, holiday traffic and any new plugin activity. Do not attribute all differences to cron.
