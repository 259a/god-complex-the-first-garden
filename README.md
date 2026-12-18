# Snowline Dispatch

A winter delivery game set in the valley from **Last Thaw**. Six settlements depend on one red pickup. Take firewood from Ember Lodge to Ivo at Pine Fuel, then collect the next shipment where the last one ended.

![Snowline pickup carrying firewood on the first route](screenshots/dispatch-start.png)

## Play offline

Download [God Complex.html](God%20Complex.html) using GitHub’s **Download raw file** button. Open the downloaded file in Chrome or Edge with hardware acceleration enabled and choose **Snowline Dispatch** in The First Garden menu. The HTML includes the game, models and renderer. No server is needed.

Saves use browser local storage. Keep the same file path and browser profile to continue a route.

## The first run

1. Press **G** to lower the tailgate, then **F** to step out.
2. Follow the green marker. Press **E** to lift a crate and **E** again at the tailgate to load it. Repeat for the second crate.
3. Return to the truck with **F**, secure the cargo with **T** and close the gate with **G**.
4. Drive east. Pass the first barricade on the left and slow down on the blue ice. Hard impacts and unsecured loads reduce your payout.
5. Stop in the green circle, open the gate, release the straps and step out. Carry both crates to Ivo. Delivering within 45 seconds of loading earns an extra $15.

| In the cab | On the street |
| --- | --- |
| ![Working mirrors, instruments and steering wheel](screenshots/cab-wheel.png) | ![Stepping out of the cab](screenshots/open-door.png) |
| ![Dashboard switches and transmission](screenshots/cab-rockers.png) | ![Lifting a crate of firewood](screenshots/lift.png) |

## Driving and cab controls

Aim at a dashboard switch and click or press **E**. Look down and to the right to reach the gear lever and parking brake. Left-click the shifter to shift up or right-click to shift down. The transmission starts in automatic.

| Input | Action |
| --- | --- |
| W / A / D | Throttle and steering |
| S / R | Brake into reverse or hold reverse in automatic |
| Space / Shift | Brake or boost in automatic |
| [ / ] | Shift down or up through R, neutral and gears 1–4 |
| U | Toggle automatic and manual. In manual use W for throttle, including in reverse, and S to brake |
| H / I | Parking brake or ignition |
| L / J / N | Headlights, hazards or horn |
| P / Y | Cycle wipers or toggle defroster |
| V / Q / Z | Switch cab, chase and hood views, check behind or recenter |
| Mouse / Tab | Look around or toggle cursor capture |
| M / B / C | Map, service bay or parked truck inspection |
| Esc | Pause, resume or save and exit from the menu |

![Inspection view of the loaded truck](screenshots/dispatch-truck.png)

## Build from source

Use a recent Node.js LTS release and npm. Run these commands from the repository root.

```sh
cd Source
npm ci
npm run build
npm test
```

The build writes the standalone HTML to the repository root. Run `npm run test:browser` with Chrome installed for the Playwright checks. They use isolated browser profiles and write screenshots to the ignored `Source/Tests/` directory.

- [Driving simulation](Source/dispatch.mjs) and [transmission](Source/gearbox.mjs)
- [Cockpit](Source/cab.js), [interactive controls](Source/cabControls.js) and [truck model](Source/thawTruck.js)
- [Pickup and delivery logic](Source/porter.mjs) and [first-person animation](Source/snowMotion.js)

The same build also contains the original First Garden globe and campaign, Sunday Hill Ranch and Last Thaw survival. See the [game guide](Read%20me.txt) for those modes. The 3D art is generated in code with Three.js. The bundled HTML includes the Three.js license.
