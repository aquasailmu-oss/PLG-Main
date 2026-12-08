import { hideFixtures } from "../support/local";

export default async function teardown() {
  await hideFixtures();
}
