import { describe, expect, it } from "vitest";
import { findLearningContext, LEARNING_CATEGORIES } from "./learning-tree";
import { SEO_PAGES } from "@/seo/site";

describe("learning-tree", () => {
  it("resolves category, current topic, and prev/next neighbors for modular Sure Balls routes", () => {
    const overview = findLearningContext("/learn/sure-balls/");
    expect(overview.currentCategory?.id).toBe("sure-balls");
    expect(overview.currentTopic?.path).toBe("/learn/sure-balls");
    expect(overview.currentTopic?.stepNumber).toBe("1.1");
    expect(overview.lessonIndex).toBe(1);
    expect(overview.categoryTotal).toBe(4);
    expect(overview.prevTopic).toBeNull();
    expect(overview.nextTopic?.path).toBe("/learn/sure-balls/paytable-and-systems");

    const bonuses = findLearningContext("/learn/sure-balls/bonuses-and-jackpot");
    expect(bonuses.currentCategory?.id).toBe("sure-balls");
    expect(bonuses.prevTopic?.path).toBe("/learn/sure-balls/markets-and-colours");
    expect(bonuses.nextTopic?.path).toBe("/lotto-in-nigeria");
  });

  it("ensures every learning topic route has SEO metadata configured", () => {
    for (const cat of LEARNING_CATEGORIES) {
      expect(cat.topics.length).toBeGreaterThan(0);
      for (const topic of cat.topics) {
        expect(SEO_PAGES[topic.path], `Missing SEO_PAGES entry for ${topic.path}`).toBeDefined();
      }
    }
  });
});
