import { describe, it, expect } from "vitest";
import { allSubjects } from "@/data/universities";
import { getSubjectIntelligence, CLUSTERS } from "@/data/subject-details";

describe("Subject details & intelligence", () => {
  it("validates all clusters have required properties for all levels", () => {
    for (const [id, cluster] of Object.entries(CLUSTERS)) {
      expect(cluster.overview?.bachelor, `${id} missing overview.bachelor`).toBeDefined();
      expect(cluster.overview?.bachelor?.coreFocus, `${id} missing bachelor coreFocus`).toBeInstanceOf(Array);
      expect(cluster.overview?.master, `${id} missing overview.master`).toBeDefined();
      expect(cluster.overview?.master?.coreFocus, `${id} missing master coreFocus`).toBeInstanceOf(Array);
      expect(cluster.overview?.phd, `${id} missing overview.phd`).toBeDefined();
      expect(cluster.overview?.phd?.coreFocus, `${id} missing phd coreFocus`).toBeInstanceOf(Array);

      expect(cluster.entryRequirements?.bachelor, `${id} missing entryRequirements.bachelor`).toBeDefined();
      expect(cluster.entryRequirements?.bachelor?.eligibleStreams, `${id} missing bachelor eligibleStreams`).toBeInstanceOf(Array);
      expect(cluster.entryRequirements?.master, `${id} missing entryRequirements.master`).toBeDefined();
      expect(cluster.entryRequirements?.master?.eligibleDegrees, `${id} missing master eligibleDegrees`).toBeInstanceOf(Array);
      expect(cluster.entryRequirements?.phd, `${id} missing entryRequirements.phd`).toBeDefined();
      expect(cluster.entryRequirements?.phd?.eligibleMasters, `${id} missing phd eligibleMasters`).toBeInstanceOf(Array);

      expect(cluster.careerScope?.roles, `${id} missing careerScope.roles`).toBeInstanceOf(Array);
      expect(cluster.whyStudyInItaly?.reasons, `${id} missing whyStudyInItaly.reasons`).toBeInstanceOf(Array);
    }
  });

  it("evaluates getSubjectIntelligence for every subject without crashing", () => {
    const subjects = allSubjects();
    expect(subjects.length).toBeGreaterThan(0);
    for (const s of subjects) {
      const info = getSubjectIntelligence(s.name, s.level);
      expect(info, `Failed for ${s.name} (${s.level})`).toBeDefined();
      expect(info.overview.coreFocus).toBeInstanceOf(Array);
      expect(info.targetAudience.eligibleDegrees).toBeInstanceOf(Array);
      expect(info.targetAudience.prerequisites).toBeInstanceOf(Array);
      expect(info.whyStudyInItaly.reasons).toBeInstanceOf(Array);
      expect(info.careerScope.roles).toBeInstanceOf(Array);
    }
  });
});
