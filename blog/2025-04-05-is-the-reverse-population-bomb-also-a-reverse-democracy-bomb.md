# Is the 'reverse population bomb' also a reverse *democracy* bomb?

## Research / Theory

### Is the 'reverse population bomb' a reverse *democracy* bomb?

There is significant discussion about a reverse population bomb, where the world's population (especially in richer countries) plummets. East asian countries such as China (due to state imposition), Japan, and S Korea are most often cited. Alice Evans asks why this is not a much bigger deal in policy circles, and whether everyone, but especially progressives, are massively *under-reacting* the possible decline.

Besides the demographic consequences, what does this mean for *regime types*? Especially, if neoliberalism and democracy have become intertwined (see @Riedl_2025_NeoliberalismThirdWave), **will the reverse population bomb be a reverse democracy bomb?** 

<img src="assets/population_by_regime_1972-2100.png" alt="populations living under regimes over time" />

*Static regime projection model based on Freedom House classifications.*  
*UN Data (actual and projected) from: [world population prospects](https://population.un.org/wpp/downloads?folder=Standard%20Projections&group=Most%20used)*  
*Freedom House 1972-2025 data from: [freedom in the world comparative, historical data.](https://freedomhouse.org/report/freedom-world#Data)*  

*Corrected on 31 December 2026: the first version left out DR Congo and, in early years, states such as the Soviet Union, and several past years did not match the ratings. The chart and the shares are recomputed, with ratings up to 2025.*


In short, *kind of (?)*. Using an extremely simple approach, I simply look at the change in % of people living in Free, Partly Free, and Not Free countries according to Freedom House. This incorporates past regime type changes, but assumes that all countries are 'locked in' after 2025.

Its certainly not a bomb, but a meaningful decline as a percentage of population. This is driven by growth among both 'partly free' and 'not free' countries (each grows by about 30% by 2100), and slowing reversing growth among democracies 

There is a decline in percentage of the population living in 'Free' countries (using Freedom House) (20.4% to 16.4%). Roughly 20% (-4pp). Interestingly, this goes to both other groups: 'Not Free' goes from 39.8% to 42.2% (+5.9% or +2.4pp) and 'Partly Free' from 39.5% to 41.1% (+4.1% or +1.6pp). 'Partly Free' gains more until about 2090, 'Not Free' after that.

**Modernization theory's caveat**: Obviously, [modernization theory](https://en.wikipedia.org/wiki/Modernization_theory) would like a word with me. But, putting that aside, this gives a (vague) sense of how population change will shift what regimes humans live in. There is also increasing uncertainty about the trajectory of global development's beneficiaries in the coming decades given widespread xenophobic immigration rhetoric, challenges to export-led development, and AI's unclear impacts on labor value – e.g.  @Acemoglu_2023_PowerProgressOur and @Autor_2024_ApplyingAIRebuild convincingly argue that AI could help or decimate the laboring class depending on who designs its use. 

The past few years certainly give some credence to @Arendt_1959_HumanCondition's warning that human agency is not strictly bound by laws or rationalist accounts of individual or state actions (and certainly Trump tariff regime undercuts arguments notions presidents/individuals can't effect the economy or political trajectories unilaterally). 

Look at the [full data and interactive widget here](https://kamranhakiman.com/pop_regime_viz/index.html).

*Note: I wanted to use this as an opportunity to learn/vibe code a dynamic react page in a single day. Starting from raw data from the UN and Freedom House. This is certainly not a definitive analysis.*

## Tooling

### Building the react tool

- React is essentially just an abstraction of a webpage, where you can interactively 'update' only portions of it based on functions and classes
- This abstraction allowing the combining of html and javascript (JS) using the javascript XML(jsx). This is not a true language, but is compiled via Babel, turning it into true JS.
- In my react tool, I have a chart component (RegimePopulationChart). This being a component makes it reusable and modular (can be called and changed independently in code). 
- React, unlike vanilla JS, also has 'states', meaning I can re-render data and calculate it live. For instance, as a percentage or absolute data. I do this 'on click' in the page.

### Hosting react on github

- Hosting react is a pain to figure out (at least at first).
- It needs to be compiled from jsx into JS, it requires having a workflow which correctly shows the compiled version from a branch (rather than the main github branch) 
- `npm run deploy` creates the branch, in `~/react_page/dist/`
- `/.github/workflows/` is where you place custom workflows to understand how to properly parse the main vs. gh-pages branches.
- having npm installed by both `pip` and `brew` is also dangerous.