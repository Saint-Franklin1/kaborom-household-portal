# Kaborom Household Portal

A lightweight household register for sub-location administrators. The portal lets an administrator record households, review the register, update records, and export a CSV for reporting.

## Run the portal

Open `index.html` in a modern browser. No installation or build step is required.

## Household records

Each record contains a household reference, household head, village, contact phone (optional), number of members, and optional address and notes. The dashboard summarizes registered households, residents, and villages. Use the search box to find records and the **Export CSV** button to download the current register.

Records are stored in the browser's local storage on the device where they were entered. This is a standalone prototype, not a shared or secure multi-user system: records do not sync between administrators or devices and should not be used as the sole copy of official records. Use **Export CSV** regularly to keep a separate backup.
