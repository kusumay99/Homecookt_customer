
import { useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

const BASE_URL = "https://api.homecookt.com";
const RESET_PASSWORD_ENDPOINT =
  `${BASE_URL}/api/v1/users/reset-password`;

const ResetPasswordScreen = () => {
  // Email passed from Forgot Password screen
  const params = useLocalSearchParams();

  const emailParam = params?.email || params?.value || "";
  const email = Array.isArray(emailParam)
    ? emailParam[0]
    : emailParam;

  // State
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false);

  const [obscurePassword, setObscurePassword] = useState(true);
  const [obscureConfirmPassword, setObscureConfirmPassword] =
    useState(true);

  const [errors, setErrors] = useState({});

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    if (!otp.trim()) {
      newErrors.otp = "Enter OTP";
    } else if (!/^\d{6}$/.test(otp.trim())) {
      newErrors.otp = "Enter the 6-digit OTP";
    }

    if (!password.trim()) {
      newErrors.password = "Enter password";
    } else if (password.length < 6) {
      newErrors.password = "Minimum 6 characters";
    }

    if (!confirmPassword.trim()) {
      newErrors.confirmPassword = "Confirm password";
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Clear an individual input error
  const clearError = (field) => {
    if (errors[field]) {
      setErrors((previous) => ({
        ...previous,
        [field]: "",
      }));
    }
  };

  // Reset password API
  const resetPassword = async () => {
    if (isLoading) {
      return;
    }

    Keyboard.dismiss();

    if (!email || !email.trim()) {
      Alert.alert(
        "Email Missing",
        "Email information was not received. Please restart the forgot password process.",
        [
          {
            text: "OK",
            onPress: () => router.replace("/Forgot_password_screen"),
          },
        ]
      );
      return;
    }

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    const controller = new AbortController();
    let timeoutId;

    try {
      timeoutId = setTimeout(() => {
        controller.abort();
      }, 15000);

      const requestBody = {
        email: email.trim(),
        otp: otp.trim(),
        new_password: password.trim(),
      };

      const response = await fetch(RESET_PASSWORD_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      let data = {};

      const responseText = await response.text();

      if (responseText) {
        try {
          data = JSON.parse(responseText);
        } catch {
          data = {
            message: responseText,
          };
        }
      }

      if (response.ok) {
        Alert.alert(
          "Success",
          data?.message || "Password reset successful. Please log in with your new password.",
          [
            {
              text: "OK",
              onPress: () => {
                router.replace("/Login_screen");
              },
            },
          ],
          {
            cancelable: false,
          }
        );

        return;
      }

      const errorMessage =
        data?.message ||
        data?.detail ||
        data?.error ||
        `Password reset failed (${response.status}). Please try again.`;

      Alert.alert("Reset Failed", errorMessage);
    } catch (error) {
      if (error?.name === "AbortError") {
        Alert.alert(
          "Connection Timeout",
          "The server took too long to respond. Please try again."
        );
      } else {
        Alert.alert(
          "Connection Error",
          error?.message ||
            "Unable to connect to the server. Please check your internet connection."
        );
      }
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      setIsLoading(false);
    }
  };

  // Invalid navigation state
  if (!email || !email.trim()) {
    return (
      <SafeAreaView style={styles.invalidContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="#FEF0E6"
        />

        <Ionicons
          name="alert-circle-outline"
          size={60}
          color="#E86A17"
        />

        <Text style={styles.invalidTitle}>
          Invalid Navigation
        </Text>

        <Text style={styles.invalidText}>
          Email information was not provided. Please restart the forgot password process.
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.replace("/Forgot_password_screen")}
        >
          <Text style={styles.backButtonText}>
            Go Back
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Screen UI
  return (
    <LinearGradient
      colors={[
        "#FEF0E6",
        "#FEF8F3",
        "#FEFBEE",
      ]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FEF0E6"
      />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : undefined
          }
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Back button */}
            <TouchableOpacity
              style={styles.topBackButton}
              onPress={() => router.back()}
              disabled={isLoading}
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color="#111111"
              />
            </TouchableOpacity>

            <View style={styles.content}>
              {/* Icon */}
              <LinearGradient
                colors={[
                  "#FF7A18",
                  "#F5B83D",
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconContainer}
              >
                <Ionicons
                  name="lock-open-outline"
                  size={42}
                  color="#FFFFFF"
                />
              </LinearGradient>

              {/* Title */}
              <Text style={styles.title}>
                Reset Password
              </Text>

              <Text style={styles.subtitle}>
                Enter the OTP sent to your email and create a new password.
              </Text>

              <Text style={styles.email}>
                {email}
              </Text>

              {/* Form card */}
              <View style={styles.card}>
                {/* OTP */}
                <View style={styles.inputContainer}>
                  <View
                    style={[
                      styles.inputWrapper,
                      errors.otp && styles.inputError,
                    ]}
                  >
                    <Ionicons
                      name="lock-closed-outline"
                      size={21}
                      color="#777777"
                      style={styles.inputIcon}
                    />

                    <TextInput
                      style={styles.input}
                      placeholder="Enter 6-digit OTP"
                      placeholderTextColor="#999999"
                      value={otp}
                      onChangeText={(value) => {
                        setOtp(
                          value.replace(/[^0-9]/g, "").slice(0, 6)
                        );
                        clearError("otp");
                      }}
                      keyboardType="number-pad"
                      maxLength={6}
                      editable={!isLoading}
                      returnKeyType="next"
                    />
                  </View>

                  {!!errors.otp && (
                    <Text style={styles.errorText}>
                      {errors.otp}
                    </Text>
                  )}
                </View>

                {/* New password */}
                <View style={styles.inputContainer}>
                  <View
                    style={[
                      styles.inputWrapper,
                      errors.password && styles.inputError,
                    ]}
                  >
                    <Ionicons
                      name="lock-closed-outline"
                      size={21}
                      color="#777777"
                      style={styles.inputIcon}
                    />

                    <TextInput
                      style={styles.input}
                      placeholder="New Password"
                      placeholderTextColor="#999999"
                      value={password}
                      onChangeText={(value) => {
                        setPassword(value);
                        clearError("password");
                      }}
                      secureTextEntry={obscurePassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!isLoading}
                      returnKeyType="next"
                    />

                    <TouchableOpacity
                      style={styles.eyeButton}
                      onPress={() =>
                        setObscurePassword((previous) => !previous)
                      }
                      disabled={isLoading}
                    >
                      <Ionicons
                        name={
                          obscurePassword
                            ? "eye-off-outline"
                            : "eye-outline"
                        }
                        size={22}
                        color="#777777"
                      />
                    </TouchableOpacity>
                  </View>

                  {!!errors.password && (
                    <Text style={styles.errorText}>
                      {errors.password}
                    </Text>
                  )}
                </View>

                {/* Confirm password */}
                <View style={styles.inputContainer}>
                  <View
                    style={[
                      styles.inputWrapper,
                      errors.confirmPassword && styles.inputError,
                    ]}
                  >
                    <Ionicons
                      name="lock-closed-outline"
                      size={21}
                      color="#777777"
                      style={styles.inputIcon}
                    />

                    <TextInput
                      style={styles.input}
                      placeholder="Confirm Password"
                      placeholderTextColor="#999999"
                      value={confirmPassword}
                      onChangeText={(value) => {
                        setConfirmPassword(value);
                        clearError("confirmPassword");
                      }}
                      secureTextEntry={obscureConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!isLoading}
                      returnKeyType="done"
                      onSubmitEditing={resetPassword}
                    />

                    <TouchableOpacity
                      style={styles.eyeButton}
                      onPress={() =>
                        setObscureConfirmPassword(
                          (previous) => !previous
                        )
                      }
                      disabled={isLoading}
                    >
                      <Ionicons
                        name={
                          obscureConfirmPassword
                            ? "eye-off-outline"
                            : "eye-outline"
                        }
                        size={22}
                        color="#777777"
                      />
                    </TouchableOpacity>
                  </View>

                  {!!errors.confirmPassword && (
                    <Text style={styles.errorText}>
                      {errors.confirmPassword}
                    </Text>
                  )}
                </View>

                {/* Reset button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={resetPassword}
                  disabled={isLoading}
                  style={[
                    styles.resetButtonWrapper,
                    isLoading && styles.disabledButton,
                  ]}
                >
                  <LinearGradient
                    colors={[
                      "#FF7A18",
                      "#F5B83D",
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.resetButton}
                  >
                    {isLoading ? (
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                      />
                    ) : (
                      <>
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={22}
                          color="#FFFFFF"
                        />

                        <Text style={styles.buttonText}>
                          Reset Password
                        </Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Back to login */}
                <TouchableOpacity
                  onPress={() => router.replace("/Login_screen")}
                  disabled={isLoading}
                  style={styles.loginButton}
                >
                  <Text style={styles.loginButtonText}>
                    Back to Login
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  safeArea: {
    flex: 1,
  },

  keyboardView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },

  topBackButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.75)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
  },

  iconContainer: {
    width: 90,
    height: 90,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E86A17",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },

  title: {
    marginTop: 24,
    fontSize: 27,
    fontWeight: "800",
    color: "#111111",
    textAlign: "center",
  },

  subtitle: {
    marginTop: 10,
    maxWidth: 330,
    fontSize: 14,
    lineHeight: 21,
    color: "#666666",
    textAlign: "center",
  },

  email: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: "#E86A17",
    textAlign: "center",
  },

  card: {
    width: "100%",
    maxWidth: 500,
    marginTop: 32,
    backgroundColor: "rgba(255,255,255,0.82)",
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(245,184,61,0.18)",
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 5,
  },

  inputContainer: {
    width: "100%",
    marginBottom: 16,
  },

  inputWrapper: {
    width: "100%",
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E6E6E6",
    borderRadius: 14,
    paddingHorizontal: 14,
  },

  inputError: {
    borderColor: "#E53935",
  },

  inputIcon: {
    marginRight: 10,
  },

  input: {
    flex: 1,
    minHeight: 54,
    fontSize: 15,
    color: "#222222",
    paddingVertical: 0,
  },

  eyeButton: {
    width: 40,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
  },

  errorText: {
    color: "#E53935",
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
  },

  resetButtonWrapper: {
    width: "100%",
    marginTop: 8,
    borderRadius: 15,
    overflow: "hidden",
    shadowColor: "#E86A17",
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },

  resetButton: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  disabledButton: {
    opacity: 0.65,
  },

  loginButton: {
    alignItems: "center",
    marginTop: 20,
    paddingVertical: 8,
  },

  loginButtonText: {
    color: "#E86A17",
    fontSize: 14,
    fontWeight: "700",
  },

  invalidContainer: {
    flex: 1,
    backgroundColor: "#FEF5EE",
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },

  invalidTitle: {
    marginTop: 20,
    fontSize: 22,
    fontWeight: "800",
    color: "#222222",
  },

  invalidText: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 21,
    color: "#666666",
    textAlign: "center",
  },

  backButton: {
    marginTop: 25,
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: "#F28C28",
  },

  backButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});

export default ResetPasswordScreen;
