# [Maple Garage](https://coolcode.ca/maplegarage/)

Which cars were built in Canada? Browse assembly towns and decades, compare documented vehicles and open the museum or factory record behind each one.

<!-- coolcode:guide -->
Find a Canadian assembly town, compare two cars and follow the museum or factory record. In U.S. model years, compare one make in two years from 1996 onward. Try Toyota in 2008 and 2025 and choose Both years to see which model IDs recur. In the wheel experiment, advance one camera frame at a time to see why forward motion can look backwards.
<!-- /coolcode:guide -->

## Sources and interpretation

Each entry in web/data/cars.json links to a museum catalogue object or a dated manufacturer statement. Additional links include the New Brunswick Museum’s design artwork and the Canadian Automotive Museum’s brochure index. The index describes holdings. Check the library for actual access. No third-party images or logos are reproduced. Original facts, summaries and links are presented for research. Rights in linked material stay with the publishers.

Town labels preserve historic distinctions. A year labels one documented example or event, as indicated on the card. Assembly, badge, designer, model year and production start can differ. This selection cannot identify a VIN, establish a complete production run or measure production volume. Prices are selected period CAD entries. A blank field means we have no entry.

The #wheel experiment is an ideal sampling model, independent of the car records. It compares true rotation and the shortest apparent step modulo one spoke interval. The arithmetic keeps half-interval ties explicit. Playback is deliberately slow, starts paused, and respects reduced motion by stepping both views. See the linked MIT explanation and web/model.mjs.

## Explore U.S. model years

[U.S. model years](https://coolcode.ca/maplegarage/#models) uses [NHTSA vPIC](https://vpic.nhtsa.dot.gov/api/). Choose a preset, or load all makes and filter the directory locally. Select two distinct model years from 1996 onward and an optional vehicle type. Select a bar, search the table by model or ID, and download the filtered CSV with retrieval time and source URLs. A shared comparison link restores the inputs. Press Compare years to retrieve fresh results. The showroom and wheel remain available if NHTSA is offline.

Two public GET operations under `https://vpic.nhtsa.dot.gov/api/vehicles/` use JSON without credentials. Load all makes requests `GetAllMakes?format=json`. Compare years calls `GetModelsForMakeIdYear/makeId/{id}/modelyear/{year}[/vehicletype/{type}]?format=json` once per year. A partial make name could match unrelated companies. The comparison uses exact Make_ID and joins on Model_ID within that make, retaining different names across years. Missing records can reflect reporting or coverage. These lists do not identify sales, assembly location, production start or discontinuation. The Canadian card links match reviewed badges only. No vehicle-level joins, background collection or server-side cache are involved.

## Expand or customize

In web/data/settings.json, models.examples holds [make ID, year A, year B, type ID] presets. Use 0 for all types. Check models.badges against GetAllMakes and the corresponding Canadian card before adding a link. Verify models.types against GetVehicleVariableValuesList/Vehicle%20Type?format=json. The directory filter shows up to 100 options at once, with exact names and IDs first. All makes remain searchable. Test and deploy changes using the steps below. To refresh a comparison, run it again in the browser.

Add an object to web/data/cars.json with a stable unique id, year and basis, make, model, town, province, original note, design (empty if unknown), priceCAD (null if unknown), publisher in source, its https url and a more object mapping labels to verified https links. Check the actual assembly evidence, year type and any special history such as a reproduction. Respect rights and request permission before reproducing collection material. Search, filters and decades derive from the file. Review additions manually. No scheduled download is needed.

Set the opening card id, example queries, camera fps, wheel rpm and spokes in web/data/settings.json. Keep the numeric defaults within the slider limits in web/index.html. Use a new id for another model year. Preserve older evidence and update the tests if changing the opening example.

## Build, test and publish

Use Python 3.12 and Node 24. The ordinary build requires no network. Install browser test support once with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Commit the reviewed inputs, source, tests, tool.json and this guide. Push main with GitHub Pages set to GitHub Actions. Verify the published link and source dates. In the CoolCode hub follow docs/tool-lifecycle.md, import the guide with `python3 scripts/sync_guides.py --with-manifests --tool maplegarage`, regenerate README and check the catalogue, Worker and watchdog registrations. Assets stay project-relative. The final build adds the shared search navigation.

## Privacy

Canadian searches and the wheel run locally. Loading the public make directory or comparing years contacts NHTSA directly. Only the make ID, years and optional vehicle type go into the model requests. Search text stays in this tab. No VIN or plate is requested. The shared counter receives aggregate tool events. Following a link opens its destination. Review the selections in any link you choose to share.
