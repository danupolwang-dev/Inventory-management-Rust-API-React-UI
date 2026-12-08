import { useState, type FormEvent } from "react";

import { login, register } from "../services/authService";
import { getErrorMessage } from "../utils/error";
import { useI18n } from "../i18n/useI18n";

interface LoginProps {
  onLogin: (accessToken: string) => void;
}

function Login({ onLogin }: LoginProps) {
  const { t } = useI18n();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  function switchMode(next: "login" | "register") {
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
  }

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await login({ email, password });

      setPassword("");
      onLogin(result.access_token);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    try {
      await register({ name, email, password });

      setNotice(t("accountCreated"));
      setMode("login");
      setName("");
      setPassword("");
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="auth-card">
        <h1>{t("appName")}</h1>
        <h2>{mode === "login" ? t("login") : t("register")}</h2>

        <div className="tabs">
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => switchMode("login")}
          >
            {t("login")}
          </button>

          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => switchMode("register")}
          >
            {t("register")}
          </button>
        </div>

        <form onSubmit={mode === "login" ? handleLogin : handleRegister}>
          {mode === "register" && (
            <div className="form-group">
              <label>{t("name")}</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label>{t("email")}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>{t("password")}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={mode === "register" ? 8 : undefined}
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading
              ? t("pleaseWait")
              : mode === "login"
                ? t("login")
                : t("createAccount")}
          </button>
        </form>

        {error && <p className="error">{error}</p>}
        {notice && <p className="success">{notice}</p>}
      </div>
    </div>
  );
}

export default Login;
