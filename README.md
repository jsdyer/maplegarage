# [Maple Garage](https://coolcode.ca/maplegarage/)

Which cars were built in Canada? Browse assembly towns and decades, compare documented vehicles and open the museum or factory record behind each one.

<!-- coolcode:guide -->
Find a Canadian assembly town, compare two cars and follow the museum or factory record. In the wheel experiment, advance one camera frame at a time to see why forward motion can look backwards.
<!-- /coolcode:guide -->

## Sources and interpretation

Each entry in web/data/cars.json links to a museum catalogue object or a dated manufacturer statement. Additional links include the New Brunswick Museum’s design artwork and the Canadian Automotive Museum’s brochure index. The index describes holdings. Check the library for actual access. No third-party images or logos are reproduced. Original facts, summaries and links are presented for research. Rights in linked material stay with the publishers.

Town labels preserve historic distinctions. A year labels one documented example or event, as indicated on the card. Assembly, badge, designer, model year and production start can differ. This selection cannot identify a VIN, establish a complete production run or measure production volume. Prices are selected period CAD entries. A blank field means we have no entry.

The #wheel experiment is an ideal sampling model, independent of the car records. It compares true rotation and the shortest apparent step modulo one spoke interval. The arithmetic keeps half-interval ties explicit. Playback is deliberately slow, starts paused, and respects reduced motion by stepping both views. See the linked MIT explanation and web/model.mjs.

## Expand or customize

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

The browser downloads the same records for every search. The shared counter receives aggregate tool events. Following a link opens its destination. Review the selections in any link you choose to share.
