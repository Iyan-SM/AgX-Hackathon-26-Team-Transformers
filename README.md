# Weather or Not

Decision-support tool that uses weather readings from two heights to tell a
pesticide applicator whether it is safe to spray, and why.
Prompt: [https://getconnecto.app/agx-hackday/challenges/1](https://getconnecto.app/agx-hackday/challenges/1)

## Getting Started

### Dependencies
* Node.js

### Installing & Executing

* Download the repository to your local device. 
* Unzip and navigate to the "AgX-Hackathon-26-Team-Transformers" folder in your terminal.
* run command:
```
npm install
npm run start
```
* Naviate to [http://localhost:5173](http://localhost:5173)

## Structure

| Branch   | Folders                    | Job |
|----------|----------------------------|-----|
| `engine` | `src/engine/`, `src/data/` | Rules and simulated scenarios |
| `ui`     | `src/components/`          | Status screen |
| `log`    | `src/log/`                 | Time-stamped log, CSV export, Open-Meteo forecast |

`src/types.ts` is the shared contract. Tell the team before changing it.

This tool supports the applicator's decision. It does not replace the
pesticide label, on-site checks or regulations.

## Authors

Contributors names

* Iyan Syeed-Miller
* Harsh Patel
* Patrick Luu
