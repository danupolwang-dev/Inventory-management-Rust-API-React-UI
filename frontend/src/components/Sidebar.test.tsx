import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

import Sidebar from "./Sidebar";
import { I18nProvider } from "../i18n/I18nContext";

afterEach(cleanup);

function renderSidebar(role: string | null) {
  return render(
    <I18nProvider>
      <Sidebar activeView="overview" role={role} onChange={vi.fn()} />
    </I18nProvider>
  );
}

describe("Sidebar role filtering", () => {
  it("shows Audit Logs only to admins", () => {
    renderSidebar("MANAGER");

    expect(screen.queryByText("Audit Logs")).toBeNull();
    expect(screen.getByText("Products")).toBeTruthy();
  });

  it("shows Audit Logs to admin", () => {
    renderSidebar("ADMIN");

    expect(screen.getByText("Audit Logs")).toBeTruthy();
  });

  it("hides role-restricted menus when the role is unknown", () => {
    renderSidebar(null);

    expect(screen.queryByText("Purchase Orders")).toBeNull();
    expect(screen.getByText("Overview")).toBeTruthy();
  });
});
