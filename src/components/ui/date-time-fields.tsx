// nativeApp\src\components\ui\date-time-fields.tsx

import { View } from "react-native";

import { DateTimeField } from "@/components/ui/date-time-field";
import { Field } from "@/components/ui/form";

type Props = {
    dateLabel: string;
    dateValue: string;
    onDateChange: (value: string) => void;
    datePlaceholder: string;
    timeLabel: string;
    timeValue: string;
    onTimeChange: (value: string) => void;
    timePlaceholder: string;
};

export function DateTimeFields({
    dateLabel,
    dateValue,
    onDateChange,
    datePlaceholder,
    timeLabel,
    timeValue,
    onTimeChange,
    timePlaceholder,
}: Props) {
    return (
        <View className="mb-4 flex-row gap-3">
            <View className="flex-1">
                <Field label={dateLabel} required className="mb-0">
                    <DateTimeField mode="date" value={dateValue} onChange={onDateChange} placeholder={datePlaceholder} />
                </Field>
            </View>
            <View className="flex-1">
                <Field label={timeLabel} className="mb-0">
                    <DateTimeField mode="time" value={timeValue} onChange={onTimeChange} placeholder={timePlaceholder} />
                </Field>
            </View>
        </View>
    );
}
