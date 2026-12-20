
import React, { useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import "./Auth.css";

function Auth() {
  const [mode, setMode] = useState("login");

  const [loginData, setLoginData] = useState({
    identifier: "",
    password: "",
  });

  const [registerData, setRegisterData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [forgotEmail, setForgotEmail] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");

  const changeMode = (newMode) => {
    setMode(newMode);
    setErrors({});
    setNotice("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const updateLogin = (e) => {
    setLoginData({
      ...loginData,
      [e.target.name]: e.target.value,
    });
  };

  const updateRegister = (e) => {
    setRegisterData({
      ...registerData,
      [e.target.name]: e.target.value,
    });
  };

  const validateLogin = () => {
    const newErrors = {};

    if (!loginData.identifier.trim()) {
      newErrors.identifier = "Enter email or mobile number.";
    }

    if (!loginData.password) {
      newErrors.password = "Enter your password.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const validateRegister = () => {
    const newErrors = {};

    if (!registerData.name.trim()) {
      newErrors.name = "Enter your full name.";
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerData.email)
    ) {
      newErrors.email = "Enter a valid email.";
    }

    if (!/^[6-9]\d{9}$/.test(registerData.phone)) {
      newErrors.phone = "Enter a valid 10-digit mobile number.";
    }

    if (registerData.password.length < 8) {
      newErrors.password = "Password must have at least 8 characters.";
    }

    if (
      registerData.password !== registerData.confirmPassword
    ) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = (e) => {
    e.preventDefault();

    if (!validateLogin()) return;

    setNotice(
      "Details are valid. Authentication will be connected with backend."
    );
  };

  const handleRegister = (e) => {
    e.preventDefault();

    if (!validateRegister()) return;

    setNotice(
      "Registration details are valid. Account creation will be connected with backend."
    );
  };

  const handleForgot = (e) => {
    e.preventDefault();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) {
      setErrors({
        forgotEmail: "Enter a valid email address.",
      });
      return;
    }

    setErrors({});

    setNotice(
      "Email is valid. Password reset will be connected with backend."
    );
  };

  const renderError = (field) => {
    return errors[field] ? (
      <small className="auth-error">{errors[field]}</small>
    ) : null;
  };

  return (
    <main className="auth-page">

      <div className="auth-shell">

        {/* LEFT SECTION */}

        <section className="auth-welcome">

          <Link to="/" className="auth-back">
            <ArrowLeft size={17} />
            Back to home
          </Link>

          <div className="auth-welcome-content">

            <div className="auth-mark">
              <Sparkles size={22} />
            </div>

            <p className="auth-eyebrow">
              KAMDHENU DRAMA
            </p>

            <h1>
              Celebrate every story with the perfect costume.
            </h1>

            <p className="auth-welcome-copy">
              Sign in to keep your costume enquiries,
              rentals and orders together in one place.
            </p>

            <div className="auth-benefit">
              <ShieldCheck size={19} />
              A simpler way to manage your celebrations
            </div>

          </div>

          <p className="auth-welcome-footer">
            Costumes • Culture • Celebration
          </p>

        </section>

        {/* RIGHT SECTION */}

        <section className="auth-panel">

          <div className="auth-panel-inner">

            {/* LOGIN */}

            {mode === "login" && (

              <>
                <p className="auth-kicker">
                  WELCOME BACK
                </p>

                <h2>Login to your account</h2>

                <p className="auth-subtitle">
                  Enter your details to continue.
                </p>

                <form onSubmit={handleLogin} noValidate>

                  <label className="auth-field">

                    <span>Email or mobile number</span>

                    <div className="auth-input-wrap">

                      <UserRound size={18} />

                      <input
                        type="text"
                        name="identifier"
                        value={loginData.identifier}
                        onChange={updateLogin}
                        placeholder="Enter email or mobile number"
                      />

                    </div>

                    {renderError("identifier")}

                  </label>

                  <label className="auth-field">

                    <span>Password</span>

                    <div className="auth-input-wrap">

                      <LockKeyhole size={18} />

                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={loginData.password}
                        onChange={updateLogin}
                        placeholder="Enter password"
                      />

                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() =>
                          setShowPassword(!showPassword)
                        }
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>

                    </div>

                    {renderError("password")}

                  </label>

                  <div className="auth-forgot-row">

                    <button
                      type="button"
                      className="auth-text-button"
                      onClick={() => changeMode("forgot")}
                    >
                      Forgot password?
                    </button>

                  </div>

                  <button className="auth-submit" type="submit">
                    Login
                  </button>

                </form>

                <p className="auth-switch">
                  Don't have an account?

                  <button
                    onClick={() => changeMode("register")}
                  >
                    Create account
                  </button>
                </p>

              </>

            )}

            {/* REGISTER */}

            {mode === "register" && (

              <>
                <p className="auth-kicker">
                  JOIN KAMDHENU DRAMA
                </p>

                <h2>Create your account</h2>

                <p className="auth-subtitle">
                  A few details to get you started.
                </p>

                <form onSubmit={handleRegister} noValidate>

                  <label className="auth-field">

                    <span>Full name</span>

                    <div className="auth-input-wrap">

                      <UserRound size={18} />

                      <input
                        name="name"
                        value={registerData.name}
                        onChange={updateRegister}
                        placeholder="Enter your full name"
                      />

                    </div>

                    {renderError("name")}

                  </label>

                  <label className="auth-field">

                    <span>Email address</span>

                    <div className="auth-input-wrap">

                      <Mail size={18} />

                      <input
                        type="email"
                        name="email"
                        value={registerData.email}
                        onChange={updateRegister}
                        placeholder="you@example.com"
                      />

                    </div>

                    {renderError("email")}

                  </label>

                  <label className="auth-field">

                    <span>Mobile number</span>

                    <div className="auth-input-wrap">

                      <Phone size={18} />

                      <span className="auth-country-code">
                        +91
                      </span>

                      <input
                        type="tel"
                        name="phone"
                        maxLength="10"
                        value={registerData.phone}
                        onChange={updateRegister}
                        placeholder="10-digit mobile number"
                      />

                    </div>

                    {renderError("phone")}

                  </label>

                  <label className="auth-field">

                    <span>Create password</span>

                    <div className="auth-input-wrap">

                      <LockKeyhole size={18} />

                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={registerData.password}
                        onChange={updateRegister}
                        placeholder="Create password"
                      />

                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() =>
                          setShowPassword(!showPassword)
                        }
                      >
                        {showPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>

                    </div>

                    {renderError("password")}

                  </label>

                  <label className="auth-field">

                    <span>Confirm password</span>

                    <div className="auth-input-wrap">

                      <LockKeyhole size={18} />

                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        name="confirmPassword"
                        value={registerData.confirmPassword}
                        onChange={updateRegister}
                        placeholder="Confirm password"
                      />

                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() =>
                          setShowConfirmPassword(
                            !showConfirmPassword
                          )
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>

                    </div>

                    {renderError("confirmPassword")}

                  </label>

                  <button className="auth-submit" type="submit">
                    Create account
                  </button>

                </form>

                <p className="auth-switch">
                  Already have an account?

                  <button
                    onClick={() => changeMode("login")}
                  >
                    Login
                  </button>
                </p>

              </>

            )}

            {/* FORGOT PASSWORD */}

            {mode === "forgot" && (

              <>
                <p className="auth-kicker">
                  ACCOUNT RECOVERY
                </p>

                <h2>Forgot password?</h2>

                <p className="auth-subtitle">
                  Enter your registered email address.
                </p>

                <form onSubmit={handleForgot} noValidate>

                  <label className="auth-field">

                    <span>Email address</span>

                    <div className="auth-input-wrap">

                      <Mail size={18} />

                      <input
                        type="email"
                        value={forgotEmail}
                        onChange={(e) =>
                          setForgotEmail(e.target.value)
                        }
                        placeholder="you@example.com"
                      />

                    </div>

                    {renderError("forgotEmail")}

                  </label>

                  <button className="auth-submit" type="submit">
                    Continue
                  </button>

                </form>

                <p className="auth-switch">

                  <button
                    onClick={() => changeMode("login")}
                  >
                    Back to login
                  </button>

                </p>

              </>

            )}

            {notice && (
              <div className="auth-notice" role="status">
                {notice}
              </div>
            )}

            <p className="auth-terms">
              By continuing, you agree to our Terms of Service
              and Privacy Policy.
            </p>

          </div>

        </section>

      </div>

    </main>
  );
}

export default Auth;
