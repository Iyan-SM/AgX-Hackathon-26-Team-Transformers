# Weather or Not

Decision-support tool that uses weather readings from two heights to tell a
pesticide applicator whether it is safe to spray, and why.

## Run it

    npm install
    npm run dev

## Who owns what

| Branch   | Folders                    | Job |
|----------|----------------------------|-----|
| `engine` | `src/engine/`, `src/data/` | Rules and simulated scenarios |
| `ui`     | `src/components/`          | Status screen |
| `log`    | `src/log/`                 | Time-stamped log, CSV export, Open-Meteo forecast |

`src/types.ts` is the shared contract. Tell the team before changing it.

This tool supports the applicator's decision. It does not replace the
pesticide label, on-site checks or regulations.
