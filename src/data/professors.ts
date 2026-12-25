/** Names, departments and emails were read on each official profile page on 2026-12-25. Papers come from OpenAlex, same day. */
import type { Professor } from "../lib/types";

const at = "2026-12-25";
const ista = { isDemo: false, university: "Institute of Science and Technology Austria", country: "Austria", lastVerified: at };
const arxiv = (id: string) => `https://doi.org/10.48550/arxiv.${id}`;
const p = (title: string, id: string) => ({ title, year: 2026, url: arxiv(id) });

export const PROFESSORS: Professor[] = [
  { id: "mohamed-elhoseiny", isDemo: false, name: "Mohamed Elhoseiny", university: "King Abdullah University of Science and Technology", country: "Saudi Arabia", department: "Computer Science, Vision-CAIR Research Group", tags: ["computer-vision", "ai-ml", "nlp"], profileUrl: "https://cemse.kaust.edu.sa/profiles/mohamed-elhoseiny", labUrl: null, email: "mohamed.elhoseiny@kaust.edu.sa", openAlexId: "A5085089542", lastVerified: at,
    papers: [p("AffectEdit: What Should an Affective Image Editing Metric Measure?", "2612.28798"), p("Harf: Bridging the Rendering Gap for Arabic Text in Text-to-Image Diffusion Models", "2612.24234"), p("What to Follow in In-Context Imitation Learning", "2612.16879")] },
  { ...ista, id: "christoph-lampert", name: "Christoph Lampert", department: "Machine Learning and Computer Vision", tags: ["ai-ml", "computer-vision", "security"], profileUrl: "https://ista.ac.at/en/research/lampert-group/", labUrl: "https://ista.ac.at/en/research/lampert-group/", email: "chl@ist.ac.at", openAlexId: "A5068085751",
    papers: [p("Federated Learning with Unlabeled Clients: Personalization Can Happen in Low Dimensions", "2505.15579"), p("Verification-Guided Safety-Repair of Learned Controllers", "2611.20781"), p("Learning Quantized Continuous Controllers for Integer Hardware", "2511.07046")] },
  { ...ista, id: "dan-alistarh", name: "Dan Alistarh", department: "Deep Algorithms and Systems Lab (DASLab)", tags: ["ai-ml", "systems", "theory"], profileUrl: "https://ista.ac.at/en/research/alistarh-group/", labUrl: "https://ista.ac.at/en/research/alistarh-group/", email: "Dan.Alistarh@ist.ac.at", openAlexId: "A5083822059",
    papers: [p("SHq: Learnable Grids for LLM Weight Quantization", "2611.02966"), p("KEEP: Dynamic Expert Sparsification for Mixture-of-Experts Models", "2611.36547"), p("WUSPruner: Second-Moment-Optimal Transforms for Structured Pruning", "2610.15394")] },
  { ...ista, id: "francesco-locatello", name: "Francesco Locatello", department: "Causal Learning and Artificial Intelligence", tags: ["ai-ml", "statistics", "computer-vision"], profileUrl: "https://ista.ac.at/en/research/locatello-group/", labUrl: "https://ista.ac.at/en/research/locatello-group/", email: "Francesco.Locatello@ista.ac.at", openAlexId: "A5073157306",
    papers: [p("Causal Discovery Under Hard Selection Bias: A New Robust Score-Matching Approach", "2610.18075"), p("Stranger Things: When Objects Appear Without Their Typical Neighbors", "2611.34881"), p("The Independence Prior of SAEs Fragments Visual Concepts", "2610.04112")] },
  { ...ista, id: "krishnendu-chatterjee", name: "Krishnendu Chatterjee", department: "Computer-Aided Verification, Game Theory", tags: ["verification", "game-theory", "theory"], profileUrl: "https://ista.ac.at/en/research/chatterjee-group/", labUrl: "https://ista.ac.at/en/research/chatterjee-group/", email: "Krishnendu.Chatterjee@ist.ac.at", openAlexId: "A5052607806",
    papers: [p("Monitorability in Multiplayer Partially Observable Stochastic Games", "2612.28241"), p("An Axiomatic Characterization of Risk in Markov Decision Processes", "2612.15085")] },
  { ...ista, id: "marco-mondelli", name: "Marco Mondelli", department: "Data Science, Machine Learning, and Information Theory", tags: ["information-theory", "ai-ml", "data-science", "telecom"], profileUrl: "https://ista.ac.at/en/research/mondelli-group/", labUrl: "https://ista.ac.at/en/research/mondelli-group/", email: "Marco.Mondelli@ist.ac.at", openAlexId: "A5061114394",
    papers: [p("Optimal finite-length scaling for Reed-Muller codes on the BEC", "2612.22719"), p("Minimax-optimal Scaling Laws in Ridge Regression via Transfer Learning", "2610.23337"), p("High-Dimensional Asymptotics and Dataset Selection for Private Transfer Learning", "2610.02578")] },
];
