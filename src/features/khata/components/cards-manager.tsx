// nativeApp\src\features\khata\components\cards-manager.tsx

import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useRef, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useTranslation } from "react-i18next";

import { ConfirmModal } from "@/components/ui/confirm-modal";
import { AtmCard } from "@/features/khata/components/atm-card";
import { CardFormSheet } from "@/features/khata/components/card-form-sheet";
import { TransferSheet } from "@/features/khata/components/transfer-sheet";
import { useBusinessData } from "@/features/khata/hooks/use-business-data";
import { useKhataStore } from "@/features/khata/store/khata-store";
import { type ICard, MAX_CARDS } from "@/features/khata/types/types";
import { cn } from "@/lib/cn";
import { colors } from "@/theme/tokens";

function ActionButton({ icon, label, disabled, onPress }: { icon: SymbolViewProps["name"]; label: string; disabled?: boolean; onPress: () => void }) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !!disabled }}
            disabled={disabled}
            onPress={onPress}
            className="min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-brand-8 border border-border-clr bg-white active:bg-page-bg"
            style={{ opacity: disabled ? 0.4 : 1 }}>
            <SymbolView name={icon} size={14} tintColor={colors["text-secondary"]} />
            <Text className="font-jakarta-semibold text-xs text-text-secondary">{label}</Text>
        </Pressable>
    );
}

export function CardsManager() {
    const { t } = useTranslation(["khata", "common"]);
    const { width: windowWidth } = useWindowDimensions();
    const { cards, dataMode } = useBusinessData();
    const addCard = useKhataStore((s) => s.addCard);
    const updateCard = useKhataStore((s) => s.updateCard);
    const deleteCard = useKhataStore((s) => s.deleteCard);

    const [selectedId, setSelectedId] = useState("");
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<ICard | null>(null);
    const [transferOpen, setTransferOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<ICard | null>(null);
    const carouselRef = useRef<ScrollView>(null);

    const active = cards.find((c) => c.id === selectedId) ?? cards[cards.length - 1];
    const activeIndex = active ? cards.findIndex((card) => card.id === active.id) : -1;
    const cardWidth = Math.min(Math.max(windowWidth - 56, 0), 355);
    const serverCards = dataMode === "demo" ? cards : cards.filter((card) => !card.localOnly);
    const activeIsLocalOnly = dataMode !== "demo" && !!active?.localOnly;
    const atMax = serverCards.length >= MAX_CARDS;

    const syncCarouselPosition = () => {
        if (activeIndex >= 0 && cardWidth > 0) {
            carouselRef.current?.scrollTo({ x: activeIndex * cardWidth, animated: false });
        }
    };

    const onCarouselMomentumEnd = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (!cardWidth) return;
        const index = Math.round(nativeEvent.contentOffset.x / cardWidth);
        const card = cards[index];
        if (card && card.id !== selectedId) setSelectedId(card.id);
    };

    const selectCard = (card: ICard, index: number) => {
        setSelectedId(card.id);
        carouselRef.current?.scrollTo({ x: index * cardWidth, animated: true });
    };

    const openForm = (card: ICard | null) => {
        setEditing(card);
        setFormOpen(true);
    };

    const confirmDelete = (card: ICard) => {
        if (dataMode !== "demo") {
            void deleteCard(card.id);
            return;
        }
        setDeleteTarget(card);
    };

    const deleteDemoCard = async (card: ICard) => {
        setDeleteTarget(null);
        if (await deleteCard(card.id)) {
            setSelectedId(cards.find((c) => c.id !== card.id)?.id ?? "");
        }
    };

    return (
        <View className="mx-4 mt-4 rounded-brand-12 border border-border-clr bg-white p-3">
            <View className="mb-3 flex-row items-center justify-between">
                <View>
                    <Text className="font-jakarta-bold text-sm text-text-dark">{t("daily.cards.title")}</Text>
                    <Text className="font-jakarta text-xs text-text-secondary-muter">{t("daily.cards.subtitle")}</Text>
                </View>
                <Pressable
                    accessibilityRole="button"
                    disabled={atMax}
                    onPress={() => openForm(null)}
                    className="min-h-10 flex-row items-center gap-1 rounded-brand-8 border border-border-clr px-3 active:bg-page-bg"
                    style={{ opacity: atMax ? 0.4 : 1 }}>
                    <SymbolView name={{ ios: "plus", android: "add", web: "add" }} size={13} tintColor={colors["text-secondary"]} />
                    <Text className="font-jakarta-semibold text-xs text-text-secondary">{t("daily.cards.add")}</Text>
                </Pressable>
            </View>

            {active ? (
                <>
                    <ScrollView
                        ref={carouselRef}
                        horizontal
                        pagingEnabled
                        bounces={false}
                        showsHorizontalScrollIndicator={false}
                        scrollEventThrottle={16}
                        onMomentumScrollEnd={onCarouselMomentumEnd}
                        onContentSizeChange={syncCarouselPosition}
                        style={{ width: cardWidth, height: cardWidth * 0.55, alignSelf: "center" }}>
                        {cards.map((card) => (
                            <View key={card.id} style={{ width: cardWidth, height: cardWidth * 0.55 }}>
                                <AtmCard card={card} />
                            </View>
                        ))}
                    </ScrollView>
                    {cards.length > 1 ? (
                        <View className="mt-2">
                            <View className="mb-1 flex-row items-center justify-center gap-1">
                                <SymbolView
                                    name={{ ios: "arrow.left.arrow.right", android: "swap_horiz", web: "swap_horiz" }}
                                    size={13}
                                    tintColor={colors["text-secondary-muted"]}
                                />
                                <Text className="font-jakarta text-[10px] text-text-secondary-muted">{t("daily.cards.swipeHint")}</Text>
                            </View>
                            <View className="flex-row items-center justify-center">
                                {cards.map((c, index) => (
                                    <Pressable
                                        key={c.id}
                                        accessibilityRole="button"
                                        accessibilityLabel={`${c.label} dikhayein`}
                                        accessibilityState={{ selected: c.id === active.id }}
                                        onPress={() => selectCard(c, index)}
                                        className="h-9 min-w-9 items-center justify-center">
                                        <View className={cn("h-2 rounded-full", c.id === active.id ? "w-5 bg-primary" : "w-2 bg-border-clr")} />
                                    </Pressable>
                                ))}
                            </View>
                        </View>
                    ) : null}
                    <View className="mt-3 flex-row gap-2">
                        <ActionButton
                            icon={{ ios: "pencil", android: "edit", web: "edit" }}
                            label={t("daily.cards.edit")}
                            disabled={activeIsLocalOnly}
                            onPress={() => openForm(active)}
                        />
                        <ActionButton
                            icon={{ ios: "trash", android: "delete", web: "delete" }}
                            label={t("daily.cards.delete")}
                            disabled={dataMode !== "demo"}
                            onPress={() => confirmDelete(active)}
                        />
                        <ActionButton
                            icon={{ ios: "arrow.left.arrow.right", android: "swap_horiz", web: "swap_horiz" }}
                            label={t("daily.cards.transfer")}
                            disabled={activeIsLocalOnly || serverCards.length < 2}
                            onPress={() => setTransferOpen(true)}
                        />
                    </View>
                    {activeIsLocalOnly ? (
                        <Text className="mt-2 text-center font-jakarta text-[10px] text-text-secondary-muted">
                            {t("backup.phoneOnlyCard")}
                        </Text>
                    ) : null}
                </>
            ) : (
                <View className="items-center gap-1.5 py-6">
                    <SymbolView name={{ ios: "creditcard", android: "credit_card", web: "credit_card" }} size={26} tintColor={colors["text-secondary-muted"]} />
                    <Text className="font-jakarta text-xs text-text-secondary-muted">{t("daily.cards.empty")}</Text>
                </View>
            )}

            <CardFormSheet
                visible={formOpen}
                card={editing}
                onClose={() => {
                    setFormOpen(false);
                    setEditing(null);
                }}
                // resolves true once the server saved it; the sheet stays open on failure
                onSubmit={(data) => (editing ? updateCard(editing.id, data) : addCard(data))}
            />
            <TransferSheet visible={transferOpen} onClose={() => setTransferOpen(false)} />
            <ConfirmModal
                visible={!!deleteTarget}
                title={t("daily.cards.deleteTitle")}
                message={deleteTarget ? `${deleteTarget.label}\n${t("daily.cards.deleteMessage")}` : ""}
                cancelLabel={t("common:actions.no")}
                confirmLabel={t("daily.cards.deleteConfirm")}
                destructive
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => deleteTarget && void deleteDemoCard(deleteTarget)}
            />
        </View>
    );
}