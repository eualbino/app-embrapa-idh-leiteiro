// External Libraries
import { useState } from "react";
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

// Contexts
import { useAuthContext } from "@/src/contexts/AuthContext";

// Hooks
import { useNetworkStatus } from "@/src/hooks/useNetworkStatus";

// Components
import { Input } from "@/src/components/commons/Input";

// Styles
import { styles } from "./styles";

interface DeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Exclusão de conta iniciada pelo usuário, exigida pela App Store
 * (Guideline 5.1.1(v)) e pelo Google Play.
 *
 * A conta é encerrada aqui mesmo — não é uma solicitação de atendimento. A
 * Embrapa é notificada em paralelo para concluir a remoção definitiva dos
 * registros do lado dela.
 */
export function DeleteAccountModal({
  visible,
  onClose,
}: DeleteAccountModalProps) {
  const { t } = useTranslation();
  const { deleteAccount } = useAuthContext();
  const { isOnline } = useNetworkStatus();

  const [password, setPassword] = useState("");

  /**
   * O aviso de erro fica aqui dentro, e não em Toast: no iOS o Toast é
   * renderizado na raiz do app, que fica atrás do modal nativo, então senha
   * errada não mostraria nada e o app pareceria travado.
   */
  const [errorMessage, setErrorMessage] = useState("");

  /**
   * Carregamento local, não o do contexto: aquele é o mesmo sinal
   * que o ProtectedLayout usa para trocar a árvore inteira por um spinner, o
   * que desmontaria esta folha no meio da exclusão.
   */
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    setPassword("");
    setErrorMessage("");
    onClose();
  };

  const handleDelete = async () => {
    if (!password.trim()) {
      setErrorMessage(t("profile.deleteAccount.errors.emptyPassword"));
      return;
    }

    if (!isOnline) {
      setErrorMessage(t("profile.deleteAccount.errors.offline"));
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await deleteAccount(password);
      // A navegação e o toast de sucesso ficam no contexto, que também limpa
      // os dados locais. Aqui só é preciso fechar a folha.
      handleClose();
    } catch (error: any) {
      setErrorMessage(
        error?.message === "WRONG_CURRENT_PASSWORD"
          ? t("profile.deleteAccount.errors.wrongPassword")
          : t("profile.deleteAccount.errors.generic"),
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
            <Text style={styles.title} accessibilityRole="header">
              {t("profile.deleteAccount.title")}
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel={t("common.cancel")}
            >
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                {t("profile.deleteAccount.warning")}
              </Text>
              <Text style={styles.detailText}>
                {t("profile.deleteAccount.whatIsRemoved")}
              </Text>
              <Text style={styles.irreversibleText}>
                {t("profile.deleteAccount.irreversible")}
              </Text>
            </View>

            {/*
              O que fica precisa ser dito com a mesma clareza do que sai: a
              Embrapa mantém as avaliações para pesquisa, e omitir isso na tela
              de exclusão seria informação enganosa ao usuário.
            */}
            <View style={styles.keptBox}>
              <Ionicons name="information-circle-outline" size={18} color="#4A5A52" />
              <Text style={styles.keptText}>
                {t("profile.deleteAccount.whatIsKept")}
              </Text>
            </View>

            <Input
              label={t("profile.deleteAccount.confirmPassword")}
              placeholder={t(
                "profile.deleteAccount.confirmPasswordPlaceholder",
              )}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (errorMessage) setErrorMessage("");
              }}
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
              accessibilityRole="button"
              accessibilityLabel={t("profile.deleteAccount.cancel")}
            >
              <Text style={styles.cancelText}>
                {t("profile.deleteAccount.cancel")}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.deleteButton,
                (isSubmitting || !password) && styles.deleteButtonDisabled,
              ]}
              onPress={handleDelete}
              disabled={isSubmitting || !password}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={t("profile.deleteAccount.submit")}
              accessibilityState={{ disabled: isSubmitting || !password }}
            >
              <Text style={styles.deleteText}>
                {isSubmitting
                  ? t("profile.deleteAccount.submitting")
                  : t("profile.deleteAccount.submit")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
