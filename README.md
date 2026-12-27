# AIO Automation website

## Office locations

Add one plain text file per office in [location](location). The file name becomes the heading on the [Locations page](https://www.aioautomation.in/locations.html). Use a name such as `Vadodara, Gujarat.txt`.

1. Write the full address on one or more lines, including the PIN code. Use UTF-8 when saving.
2. Optionally paste the Google listing or Google Maps share link on a separate line. The website generates directions from the address even without a link.
3. Commit to `main` and let **Publish AIO Automation** finish. Edit the file to update an address, or delete it to remove the office.

See [Anand, Gujarat.txt](location/Anand%2C%20Gujarat.txt) for a working example. An empty file is ignored. If no addresses are listed, visitors see the team's contact details. Only put public business information in this repository.

## Job openings

Add a job description in [job](job) as a `.txt`, `.docx` or `.doc` file. The file name is the job title. An optional first line such as `2 openings`, followed by a blank line and the duties, displays the number of vacancies.

## Local checks

Run from the repository root with Python 3. Use the system package `antiword` if you have legacy Word `.doc` files.

```sh
python3 _build/publish.py
python3 _build/check_site.py
```

The generated site goes into `_site`. GitHub Actions rebuilds it on every push to `main`.
