/* Hand corrections, merged over the generated data/logos.js.
 *
 * Two reasons an entry is here:
 *
 * 1. The org mark genuinely IS the product mark (AMD Instinct, Huawei Ascend),
 *    which the fetcher will not do on its own — matching Simple Icons on `org`
 *    collapses CUDA, NCCL, NVLink and InfiniBand onto the NVIDIA mark.
 * 2. A name collision with an unrelated brand. Modular MAX is not Max/MSP,
 *    Vespa is not the scooter, Swarm is not Foursquare, HELM is not Kubernetes
 *    Helm, Falcon is not the Python web framework. Those slugs are in SI_DENY
 *    in tools/fetch-logos.mjs and resolved here instead.
 *
 * Anything not listed keeps whatever the pipeline resolved, or falls back to a
 * generated monogram. Safe to edit; never regenerated.
 */
window.AINL_LOGO_OVERRIDES = {
  "ada":                      "assets/logos/s2-ada-cx.png",
  "amd-instinct":             "assets/logos/si-amd.svg",
  "amd-sev-snp":              "assets/logos/si-amd.svg",
  "amp":                      "assets/logos/gh-sourcegraph.png",
  "aporia-guardrails":        "assets/logos/gh-aporia.png",
  "calypsoai":                "assets/logos/si-f5.svg",
  "cloudflare-ai-gateway":    "assets/logos/si-cloudflare.svg",
  "composer":                 "assets/logos/gh-mosaicml.png",
  "data-cards":               "assets/logos/si-google.svg",
  "falcon":                   "assets/logos/gh-tiiuae.png",
  "graphite":                 "assets/logos/gh-withgraphite.png",
  "helm":                     "assets/logos/gh-stanford-crfm.png",
  "huawei-ascend":            "assets/logos/si-huawei.svg",
  "ibm-ai-factsheets":        "assets/logos/si-ibm.svg",
  "inflection-pi":            "assets/logos/s2-pi-ai.png",
  "lamini":                   "assets/logos/gh-lamini-ai.png",
  "llamacloud":               "assets/logos/gh-run-llama.png",
  "microsoft-copilot":        "assets/logos/gh-microsoft.png",
  "modelbit":                 "assets/logos/gh-modelbit.png",
  "modular-max":              "assets/logos/gh-modular.png",
  "numbers-station":          "assets/logos/gh-numbersstationai.png",
  "openai-swarm":             "assets/logos/gh-openai.png",
  "pinecone":                 "assets/logos/gh-pinecone-io.png",
  "playai":                   "assets/logos/gh-playht.png",
  "protect-ai":               "assets/logos/si-paloaltonetworks.svg",
  "rev-ai":                   "assets/logos/gh-revdotcom.png",
  "rime":                     "assets/logos/s2-rime-ai.png",
  "robust-intelligence":      "assets/logos/si-cisco.svg",
  "run-ai":                   "assets/logos/si-nvidia.svg",
  "sambanova-cloud":          "assets/logos/gh-sambanova.png",
  "sensenova":                "assets/logos/gh-sensetime.png",
  "styra-das":                "assets/logos/gh-styrainc.png",
  "synthesia":                "assets/logos/gh-synthesia-ai.png",
  "truefoundry-gateway":      "assets/logos/gh-truefoundry.png",
  "vespa":                    "assets/logos/gh-vespa-engine.png",
  "yellow-ai":                "assets/logos/gh-yellowmessenger.png"
};
