// External Libraries
import { useState, useMemo } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useTranslation } from "react-i18next";
import { Ionicons } from "@expo/vector-icons";

// Context
import { useAuthContext } from "@/src/contexts/AuthContext";

// Components
import { Input } from "@/src/components/commons/Input";

// Styles
import { styles } from "./styles";

interface ChangePasswordModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ visible, onClose }: ChangePasswordModalProps) {
  const { t } = useTranslation();
  const { changePassword } = useAuthContext();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const passwordValidation = useMemo(() => {
    return {
      minLength: newPassword.length >= 8,
      hasUpperCase: /[A-Z]/.test(newPassword),
      hasLowerCase: /[a-z]/.test(newPassword),
      hasNumber: /[0-9]/.test(newPassword),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword),
    };
  }, [newPassword]);

  const isPasswordValid = useMemo(
    () => Object.values(passwordValidation).every(Boolean),
    [passwordValidation],
  );

  /**
   * O aviso de erro fica aqui dentro, e não em Toast: no iOS o Toast é
   * renderizado na raiz do app, que fica atrás do modal nativo, então o
   * usuário não veria aviso nenhum ao errar a senha atual.
   */
  const [errorMessage, setErrorMessage] = useState("");

  /**
   * Carregamento local, não o do contexto: aquele é o mesmo sinal que o
   * ProtectedLayout usa para trocar a árvore inteira por um spinner, o que
   * desmontaria esta folha no meio da requisição.
   */
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setErrorMessage("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!currentPassword.trim()) {
      setErrorMessage(t("profile.changePassword.errors.emptyCurrentPassword"));
      return;
    }

    if (!isPasswordValid) {
      setErrorMessage(t("profile.changePassword.errors.invalidPassword"));
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage(t("profile.changePassword.errors.passwordMismatch"));
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMessage(t("profile.changePassword.errors.samePassword"));
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await changePassword(currentPassword, newPassword);
      handleClose();
    } catch (error: any) {
      // O contexto já avisa por Toast, invisível no iOS enquanto esta folha
      // está aberta. Por isso o mesmo aviso é repetido aqui dentro.
      const errorMap: Record<string, string> = {
        WRONG_CURRENT_PASSWORD: t(
          "profile.changePassword.errors.wrongCurrentPassword",
        ),
        offline: t("profile.changePassword.errors.offline"),
      };
      setErrorMessage(
        errorMap[error?.message] || t("profile.changePassword.errors.generic"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.overlay}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{t("profile.changePassword.title")}</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Input
              label={t("profile.changePassword.currentPassword")}
              placeholder={t("profile.changePassword.currentPasswordPlaceholder")}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSubmitting}
            />

            <Input
              label={t("profile.changePassword.newPassword")}
              placeholder={t("profile.changePassword.newPasswordPlaceholder")}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSubmitting}
            />

            <View style={styles.passwordRequirements}>
              <Text
                style={[
                  styles.requirementText,
                  passwordValidation.minLength
                    ? styles.requirementMet
                    : styles.requirementNotMet,
                ]}
              >
                {passwordValidation.minLength ? "✓" : "○"}{" "}
                {t("forgotPassword.passwordRequirements.minLength")}
              </Text>
              <Text
                style={[
                  styles.requirementText,
                  passwordValidation.hasUpperCase
                    ? styles.requirementMet
                    : styles.requirementNotMet,
                ]}
              >
                {passwordValidation.hasUpperCase ? "✓" : "○"}{" "}
                {t("forgotPassword.passwordRequirements.hasUpperCase")}
              </Text>
              <Text
                style={[
                  styles.requirementText,
                  passwordValidation.hasLowerCase
                    ? styles.requirementMet
                    : styles.requirementNotMet,
                ]}
              >
                {passwordValidation.hasLowerCase ? "✓" : "○"}{" "}
                {t("forgotPassword.passwordRequirements.hasLowerCase")}
              </Text>
              <Text
                style={[
                  styles.requirementText,
                  passwordValidation.hasNumber
                    ? styles.requirementMet
                    : styles.requirementNotMet,
                ]}
              >
                {passwordValidation.hasNumber ? "✓" : "○"}{" "}
                {t("forgotPassword.passwordRequirements.hasNumber")}
              </Text>
              <Text
                style={[
                  styles.requirementText,
                  passwordValidation.hasSpecialChar
                    ? styles.requirementMet
                    : styles.requirementNotMet,
                ]}
              >
                {passwordValidation.hasSpecialChar ? "✓" : "○"}{" "}
                {t("forgotPassword.passwordRequirements.hasSpecialChar")}
              </Text>
            </View>

            <Input
              label={t("profile.changePassword.confirmPassword")}
              placeholder={t("profile.changePassword.confirmPasswordPlaceholder")}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSubmitting}
            />

            {!!errorMessage && (
              <Text style={styles.errorText} accessibilityRole="alert">
                {errorMessage}
              </Text>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleClose}
              activeOpacity={0.7}
              disabled={isSubmitting}
            >
              <Text style={styles.cancelText}>{t("common.cancel")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSubmit}
              disabled={
                isSubmitting ||
                !currentPassword ||
                !isPasswordValid ||
                newPassword !== confirmPassword
              }
              activeOpacity={0.7}
            >
              <Text style={styles.saveText}>
                {isSubmitting
                  ? t("profile.changePassword.submitting")
                  : t("profile.changePassword.submit")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
