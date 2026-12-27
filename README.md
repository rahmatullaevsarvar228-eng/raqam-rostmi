# Raqam rostmi? (Is this number real?)

A statistics literacy tool for students. It does not call news false: it shows what follows from the numbers and what does not.

Built for Cosmo Hacks 2026 (College/University division), theme "Tech for Student & Community Life".

## Problem
Students meet headlines such as "salaries grew 15%" and often read more into them than the figures show.

## Tools
| Tool | Question |
|---|---|
| Real growth | Did pay grow after inflation? |
| Percent vs points | Is 5% to 7% "+2" or "+40%"? |
| Per person | Did GDP per capita grow? |
| Mean vs median | Is the average typical? |
| Low base | How big is +300%? |

Each headline gets one of three statuses: **Follows**, **Does not follow**, **Not enough data**. Statuses are fixed rules in `logic.js`.

## Run
Open `index.html` in a browser. No build step.

## Test
    node --test logic.test.js

## Data
World Bank, World Development Indicators, Uzbekistan: `FP.CPI.TOTL.ZG`, `NY.GDP.MKTP.KD.ZG`, `NY.GDP.PCAP.KD.ZG`, `SP.POP.GROW`. The site calls the public API and falls back to a saved copy (`data.js`). Licence of the data: CC BY 4.0.

## Built with
HTML, CSS, JavaScript, Chart.js (MIT).

## Use of AI
The code, interface texts, Uzbek translation and demo materials were generated with Claude (Anthropic), following a specification that the author chose and refined. No AI model runs inside the site.

## Limitations
Annual data with a publication delay. The tools check arithmetic and wording, not whether a source is honest.
