# Render Free preparation

The candidate passed the requested local review and authorized GitHub publication and Render Free deployment. The GitHub repository is published; Render deployment is pending account access. Paid services and charges remain outside the authorized scope.

The [Free service documentation](https://render.com/docs/free) says a free web service cannot receive private network traffic. Both entries in [render.yaml](../render.yaml) are public Docker web services with plan free, /health probes and automatic deploys disabled. The local Compose hostname works only in Compose. Render must use the scorer’s public HTTPS origin. The desk image generates desk.sqlite during the build and reads it without a disk mount. The scorer image has no database file.

## After manual approval and publication authorization

1. Check the actual workspace allowance and billing controls first. Confirm no paid upgrades, pipeline or bandwidth overages are possible. If the account cannot meet that condition, stop and report the blocker. Two continuously active services could exceed the shared 750 instance-hours per month. Do not use keep-alive traffic.
2. Record the real GitHub URL and update the README and UI link. Publish only with permission. Review the [Blueprint fields](https://render.com/docs/blueprint-spec) and verify both plans before provisioning.
3. SCORING_URL uses sync false. If prompted before names are assigned, supply the intended public scorer origin, then verify the assigned hostname in the dashboard. Correct the desk variable to the actual https://…onrender.com origin without a path and redeploy the desk if needed. Never use a private hostname. Both servers use Render's supplied PORT.
4. Check both /health URLs and the desk diagnostics. Run the manual workflow against the actual public URL and update the public links. Repeat after at least 15 idle minutes. Each service can take around a minute to wake. The desk can serve the inventory while scoring is asleep. Retry the live explanation after wake-up.
5. If any free-tier constraint fails, report the concrete cause before changing architecture or spending money.
