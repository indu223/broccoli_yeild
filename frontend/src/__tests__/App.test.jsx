import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { MemoryRouter } from "react-router-dom";
import "../i18n";
import LandingPage from "../pages/LandingPage";
import LoginPage from "../pages/LoginPage";
import { AuthProvider } from "../context/AuthContext";

describe("Broccoli AI Frontend", () => {
  it("renders LandingPage with project title", () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/AI-Powered Broccoli Yield Prediction/i).length).toBeGreaterThan(0);
  });

  it("renders LoginPage with 1-click demo buttons", () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText("Farmer")).toBeInTheDocument();
    expect(screen.getByText("Agri Officer")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });
});
