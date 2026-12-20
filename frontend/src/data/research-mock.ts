import type {
  ResearchCollection,
  ResearchNote,
  ResearchPaper,
} from "@/types/research";

export const SAMPLE_PAPERS: ResearchPaper[] = [
  {
    id: "self-rag-2024",
    title:
      "Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection",
    authors:
      "Akari Asai, Zeqiu Wu, Yizhong Wang, Avirup Sil, Hannaneh Hajishirzi",
    affiliations:
      "1 University of Washington, 2 IBM Research AI, 3 Allen Institute for AI",
    year: 2024,
    venue: "ICLR 2024 Oral",
    domain: "Natural Language Processing",
    publicationType: "Conference Paper",
    source: "arXiv",
    doi: "10.48550/arXiv.2310.11511",
    citationsCount: 912,
    openAccess: true,
    collectionName: "RAG & Citation Grounding",
    pdfIndexed: true,
    tags: [
      "Retrieval-Augmented Generation",
      "Self-Reflection",
      "Factuality",
      "Citation Grounding",
    ],
    abstract:
      "Despite their remarkable capabilities, large language models (LLMs) often produce responses containing factual inaccuracies due to their sole reliance on parametric knowledge. Retrieval-Augmented Generation (RAG) mitigates this by incorporating external knowledge, yet indiscriminately retrieving a fixed number of passages regardless of necessity can degrade generation quality. We introduce Self-Reflective Retrieval-Augmented Generation (Self-RAG), a framework that trains a single arbitrary LM to adaptively retrieve passages on demand, generate text, and reflect on its own generation using special reflection tokens.",
    sections: [
      {
        heading: "1. Introduction",
        pages: "Pages 1–2",
        content:
          "Conventional RAG systems retrieve top-k documents for every user query before generation. When queries are creative or self-contained, unnecessary retrieval introduces off-topic noise. Furthermore, standard RAG models are not explicitly trained to verify whether their generated claims are entailed by the retrieved evidence, leaving open-domain systems vulnerable to subtle hallucinations.",
      },
      {
        heading: "2. Methodology",
        pages: "Pages 3–5",
        content:
          "Self-RAG interleaves generation with four classes of discrete reflection tokens: Retrieve (decides whether retrieval is needed), IsREL (evaluates passage relevance), IsSUP (verifies factual entailment), and IsUSE (scores overall utility). A critic model trained on GPT-4 annotations augments the training corpus with these tokens, enabling the generator to perform controllable beam search at inference time.",
      },
      {
        heading: "3. Results",
        pages: "Pages 6–8",
        content:
          "Evaluated across six tasks including PopQA, TriviaQA, PubHealth, and ASQA, Self-RAG (7B and 13B) outperforms ChatGPT and Llama2-chat + RAG on open-domain QA accuracy and citation precision. Notably, on ASQA long-form factuality, Self-RAG 13B achieves a +14.2% improvement in citation recall over standard RAG baselines.",
      },
      {
        heading: "4. Conclusion",
        pages: "Page 9",
        content:
          "By unifying adaptive retrieval and fine-grained self-critique inside a single language model, Self-RAG establishes a practical paradigm for trustworthy, verifiable text generation without sacrificing fluency.",
      },
    ],
    aiSummary: {
      pages: "Pages 1–9",
      summary:
        "Self-RAG trains a single LLM to dynamically decide when to retrieve external passages and to critique its own output using four reflection tokens (Retrieve, IsREL, IsSUP, IsUSE), boosting citation precision across 6 benchmarks.",
      keyFindings: [
        {
          page: "[P.6]",
          text: "Self-RAG 7B outperforms Llama2-13B + RAG on PopQA (+11.4% accuracy).",
        },
        {
          page: "[P.7]",
          text: "Controllable segment-level beam search trades latency for higher factual support.",
        },
        {
          page: "[P.8]",
          text: "Adaptive retrieval skips unnecessary lookups on 38% of open-ended prompts.",
        },
      ],
      contributions: [
        "Introduces discrete reflection tokens for end-to-end retrieval + verification.",
        "Releases open-weight 7B and 13B models plus critic training data.",
      ],
      limitations: [
        "Critic model distillation depends on proprietary GPT-4 supervision [Page 4].",
        "Segment-level tree decoding increases inference latency on long outputs [Page 9].",
      ],
    },
  },
  {
    id: "lewis-rag-2020",
    title:
      "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
    authors:
      "Patrick Lewis, Ethan Perez, Aleksandra Piktus, Fabio Petroni",
    affiliations: "Facebook AI Research, University College London, NYU",
    year: 2020,
    venue: "NeurIPS 2020",
    domain: "Information Retrieval",
    publicationType: "Conference Paper",
    source: "Semantic Scholar",
    doi: "10.48550/arXiv.2005.11401",
    citationsCount: 4820,
    openAccess: true,
    collectionName: "RAG & Citation Grounding",
    pdfIndexed: true,
    tags: ["Dense Passage Retrieval", "Seq2Seq", "Open-Domain QA", "MIPS"],
    abstract:
      "Large pre-trained language models store factual knowledge in their parameters, but their ability to access and precisely manipulate knowledge is still limited. We explore a general-purpose fine-tuning recipe for retrieval-augmented generation (RAG) combining pre-trained parametric and non-parametric memory for language generation.",
    sections: [
      {
        heading: "1. Introduction",
        pages: "Pages 1–2",
        content:
          "Pre-trained neural language models cannot easily expand or revise their memory, nor can they straightforwardly provide provenance for their predictions. Hybrid models combine parametric seq2seq generators with a dense vector index of Wikipedia.",
      },
      {
        heading: "2. Methods",
        pages: "Pages 3–5",
        content:
          "We formulate RAG-Sequence and RAG-Token, marginalizing over top-k documents retrieved via Dense Passage Retrieval (DPR) using Maximum Inner Product Search (MIPS) in FAISS without an explicit entailment verifier.",
      },
      {
        heading: "3. Experiments",
        pages: "Pages 6–8",
        content:
          "RAG sets new state-of-the-art results on Natural Questions (44.5 EM), WebQuestions, and CuratedTrec while generating more specific, diverse, and factual answers than purely parametric T5-11B.",
      },
    ],
    aiSummary: {
      pages: "Pages 1–8",
      summary:
        "Lewis et al. introduce the foundational RAG framework pairing a BART-large generator with a differentiable DPR Wikipedia index, outperforming much larger parametric models on knowledge-intensive tasks.",
      keyFindings: [
        {
          page: "[P.6]",
          text: "Achieves 44.5 EM on Natural Questions with 25x fewer parameters than T5-11B.",
        },
        {
          page: "[P.7]",
          text: "Hot-swapping the non-parametric index updates world knowledge without retraining.",
        },
      ],
      contributions: [
        "End-to-end differentiable training over retrieved Wikipedia passages.",
        "Demonstrates RAG-Sequence and RAG-Token marginalization.",
      ],
      limitations: [
        "Always retrieves fixed top-k passages regardless of query complexity [Page 3].",
        "No explicit entailment verification over generated tokens [Page 5].",
      ],
    },
  },
  {
    id: "biomedical-citation-2024",
    title:
      "Evaluating Citation Grounding in Biomedical Retrieval-Augmented LLMs",
    authors: "Maya Lin, David Chen, Priya Nair",
    affiliations: "Stanford Biomedical Informatics",
    year: 2024,
    venue: "JAMIA 2024",
    domain: "Biomedical Informatics",
    publicationType: "Journal Article",
    source: "OpenAlex",
    doi: "10.1093/jamia/ocae084",
    citationsCount: 164,
    openAccess: true,
    collectionName: "Biomedical LLM Benchmarks",
    pdfIndexed: true,
    tags: ["Biomedical QA", "Citation Verification", "Clinical Safety"],
    abstract:
      "Clinical deployment of retrieval-augmented language models requires strict provenance between generated recommendations and peer-reviewed trials. We benchmark five citation verification architectures on PubMedQA and BioASQ.",
    sections: [
      {
        heading: "1. Background",
        pages: "Pages 1–2",
        content:
          "Fabricated clinical citations remain a critical barrier to adopting LLMs for literature synthesis and evidence-based guideline checking.",
      },
      {
        heading: "2. Evaluation Protocol",
        pages: "Pages 3–5",
        content:
          "Clinician annotators scored 1,200 claim-citation pairs across PubMed abstracts and full-text PMC articles using NLI entailment checks.",
      },
    ],
  },
  {
    id: "graphrag-2024",
    title:
      "From Local to Global: A Graph RAG Approach to Query-Focused Summarization",
    authors: "Darren Edge, Ha Trinh, Newman Cheng",
    affiliations: "Microsoft Research",
    year: 2024,
    venue: "arXiv Preprint",
    domain: "Machine Learning Systems",
    publicationType: "Preprint",
    source: "arXiv",
    doi: "10.48550/arXiv.2404.16130",
    citationsCount: 340,
    openAccess: true,
    collectionName: "Graph Retrieval Methods",
    pdfIndexed: true,
    tags: ["Graph RAG", "Knowledge Graphs", "Global Summarization"],
    abstract:
      "The use of retrieval-augmented generation (RAG) to retrieve relevant information from an external knowledge source enables large language models to answer questions over private and/or previously unseen document collections. However, RAG fails on global questions directed at an entire text corpus, such as 'What are the main themes in the dataset?'.",
  },
  {
    id: "flare-2023",
    title: "Active Retrieval Augmented Generation (FLARE)",
    authors: "Zhengbao Jiang, Frank F. Xu, Luyu Gao",
    affiliations: "Carnegie Mellon University",
    year: 2023,
    venue: "EMNLP 2023",
    domain: "Natural Language Processing",
    publicationType: "Conference Paper",
    source: "Semantic Scholar",
    doi: "10.18653/v1/2023.emnlp-main.495",
    citationsCount: 512,
    openAccess: true,
    collectionName: "RAG & Citation Grounding",
    pdfIndexed: true,
    tags: ["Active Retrieval", "Long-Form Generation", "Uncertainty"],
    abstract:
      "Despite the remarkable success of large language models (LLMs), their generated long-form outputs often suffer from hallucinations. We propose Forward-Looking Active REtrieval augmented generation (FLARE), which iteratively uses predictions of upcoming sentences to anticipate future content and retrieve relevant documents when low-confidence tokens appear.",
  },
  {
    id: "crag-2024",
    title: "Corrective Retrieval Augmented Generation (CRAG)",
    authors: "Shi-Qi Yan, Jia-Chen Gu, Yun Zhu, Zhen-Hua Ling",
    affiliations: "USTC",
    year: 2024,
    venue: "arXiv Preprint",
    domain: "Information Retrieval",
    publicationType: "Preprint",
    source: "Crossref",
    doi: "10.48550/arXiv.2401.15884",
    citationsCount: 218,
    openAccess: false,
    collectionName: "Thesis Literature Review",
    pdfIndexed: false,
    tags: ["Retrieval Evaluation", "Corrective RAG", "Web Fallback"],
    abstract:
      "Large language models inevitably exhibit hallucinations since the accuracy of generated texts cannot be secured solely by the parametric knowledge they encapsulate. We design a lightweight retrieval evaluator to assess overall document quality and trigger corrective knowledge refinement or web searches.",
  },
];

export const SAMPLE_COLLECTIONS: ResearchCollection[] = [
  {
    id: "col-1",
    name: "RAG & Citation Grounding",
    paperCount: 14,
    updatedAt: "Updated 2 hours ago",
    accentColor: "secondary",
  },
  {
    id: "col-2",
    name: "Biomedical LLM Benchmarks",
    paperCount: 11,
    updatedAt: "Updated yesterday",
    accentColor: "tertiary",
  },
  {
    id: "col-3",
    name: "Graph Retrieval Methods",
    paperCount: 9,
    updatedAt: "Updated 4 days ago",
    accentColor: "success",
  },
  {
    id: "col-4",
    name: "Thesis Literature Review",
    paperCount: 14,
    updatedAt: "Updated last week",
    accentColor: "primary",
  },
];

export const SAMPLE_NOTES: ResearchNote[] = [
  {
    id: "note-1",
    tag: "Self-RAG (2024)",
    tagColor: "cyan",
    updatedLabel: "Today",
    linkedPaper: "Self-RAG (Asai et al., 2024)",
    title: "Reflection Token Thresholds for Biomedical QA",
    body: `Key observations from Self-RAG [Paper 2, Page 4]:

1. Adaptive Retrieval Threshold:
When the predicted probability of the Retrieve token exceeds τ = 0.2, the model triggers Contriever-MSMARCO lookup. On open-ended clinical prompts, lowering τ to 0.15 increases recall without hurting fluency.

2. Factual Verification (IsSUP):
During segment-level beam search, weighting IsSUP=1.0 and IsREL=0.5 prioritizes citation precision over response length.

Next Experiment:
- Compare Self-RAG 13B against FLARE on PubHealth and BioASQ benchmarks.`,
  },
  {
    id: "note-2",
    tag: "Literature Review",
    tagColor: "tertiary",
    updatedLabel: "Yesterday",
    linkedPaper: "Lewis et al. (2020) & FLARE (2023)",
    title: "Static vs. Adaptive Retrieval Synthesis",
    body: `Comparison notes across Lewis et al. (2020), FLARE (2023), and Self-RAG (2024):

- Lewis et al. retrieve fixed top-k=5 passages once per query [Paper 1, Page 3].
- FLARE triggers retrieval mid-generation when token log-probs fall below threshold.
- Self-RAG internalizes retrieval gating via discrete reflection tokens [Paper 2, Page 4].`,
  },
  {
    id: "note-3",
    tag: "GraphRAG",
    tagColor: "emerald",
    updatedLabel: "3d ago",
    linkedPaper: "Edge et al. (2024)",
    title: "Community Summarization Latency in GraphRAG",
    body: `Indexing 500 PDFs with entity-centric community graphs requires higher upfront LLM token budget, but improves global sensemaking queries over dense vector top-k retrieval.`,
  },
];
