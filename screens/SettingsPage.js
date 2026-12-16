import React, { useState } from 'react';
import {
 View,
 Text,
 StyleSheet,
 ScrollView,
 TouchableOpacity,
 Switch,
 Alert,
} from 'react-native';

import {
 BookOpen,
 RotateCw,
 Languages,
 Volume2,
 Bell,
 ChevronRight,
} from 'lucide-react-native';

export default function SettingsPage() {
 const [soundEnabled, setSoundEnabled] = useState(true);
 const [remindersEnabled, setRemindersEnabled] = useState(true);

 const showGoalOptions = () => {
 Alert.alert(
 'Дневная цель',
 'Выберите количество слов в день',
 [
 { text: '5 слов', onPress: () => {} },
 { text: '10 слов', onPress: () => {} },
 { text: '15 слов', onPress: () => {} },
 { text: 'Отмена', style: 'cancel' },
 ]
 );
 };

 const showLanguageOptions = () => {
 Alert.alert(
 'Язык перевода',
 'Выберите язык',
 [
 { text: 'Русский', onPress: () => {} },
 { text: 'Английский', onPress: () => {} },
 { text: 'Испанский', onPress: () => {} },
 { text: 'Отмена', style: 'cancel' },
 ]
 );
 };

 return (
 <ScrollView
 style={styles.container}
 contentContainerStyle={styles.content}
 showsVerticalScrollIndicator={false}
 >
 <Text style={styles.title}>Настройки</Text>

 {/* Английский язык */}
 <TouchableOpacity
 style={styles.languageCard}
 activeOpacity={0.75}
 >
 <View style={styles.iconBox}>
 <BookOpen size={23} color="#414D91" />
 </View>

 <View style={styles.rowInfo}>
 <Text style={styles.rowTitle}>Английский язык</Text>
 <Text style={styles.rowSubtitle}>
 Перевод на русский
 </Text>
 </View>
 </TouchableOpacity>

 {/* Обучение */}
 <Text style={styles.sectionTitle}>Обучение</Text>

 <View style={styles.settingsGroup}>
 <TouchableOpacity
 style={styles.settingRow}
 activeOpacity={0.7}
 onPress={showGoalOptions}
 >
 <View style={styles.iconBox}>
 <RotateCw size={23} color="#5265B5" />
 </View>

 <View style={styles.rowInfo}>
 <Text style={styles.rowTitle}>Дневная цель</Text>
 <Text style={styles.rowSubtitle}>5 слов в день</Text>
 </View>

 <ChevronRight size={21} color="#858895" />
 </TouchableOpacity>

 <View style={styles.separator} />

 <TouchableOpacity
 style={styles.settingRow}
 activeOpacity={0.7}
 onPress={showLanguageOptions}
 >
 <View style={styles.iconBox}>
 <Languages size={23} color="#5265B5" />
 </View>

 <View style={styles.rowInfo}>
 <Text style={styles.rowTitle}>Язык перевода</Text>
 <Text style={styles.rowSubtitle}>Русский</Text>
 </View>

 <ChevronRight size={21} color="#858895" />
 </TouchableOpacity>

 <View style={styles.separator} />

 <View style={styles.settingRow}>
 <View style={styles.iconBox}>
 <Volume2 size={23} color="#5265B5" />
 </View>

 <View style={styles.rowInfo}>
 <Text style={styles.rowTitle}>Звук карточек</Text>
 <Text style={styles.rowSubtitle}>
 Произношение слов
 </Text>
 </View>

 <Switch
 value={soundEnabled}
 onValueChange={setSoundEnabled}
 trackColor={{
 false: '#D5D7DF',
 true: '#4964D9',
 }}
 thumbColor="#FFFFFF"
 />
 </View>
 </View>

 {/* Уведомления */}
 <Text style={styles.sectionTitle}>
 Уведомления
 </Text>

 <View style={styles.settingsGroup}>
 <View style={styles.settingRow}>
 <View style={styles.iconBox}>
 <Bell size={23} color="#5265B5" />
 </View>

 <View style={styles.rowInfo}>
 <Text style={styles.rowTitle}>Напоминания</Text>
 <Text style={styles.rowSubtitle}>
 Каждый день в 19:00
 </Text>
 </View>

 <Switch
 value={remindersEnabled}
 onValueChange={setRemindersEnabled}
 trackColor={{
 false: '#D5D7DF',
 true: '#4964D9',
 }}
 thumbColor="#FFFFFF"
 />
 </View>
 </View>
 </ScrollView>
 );
}

const styles = StyleSheet.create({
 container: {
 flex: 1,
 backgroundColor: '#F8F9FC',
 },

 content: {
 paddingHorizontal: 24,
 paddingTop: 24,
 paddingBottom: 35,
 },

 title: {
 fontSize: 28,
 fontWeight: '500',
 color: '#30313A',
 textAlign: 'center',
 marginBottom: 38,
 },

 languageCard: {
 minHeight: 105,
 backgroundColor: '#EEF1F7',
 borderWidth: 1,
 borderColor: '#DDE1EA',
 borderRadius: 18,
 padding: 14,
 flexDirection: 'row',
 alignItems: 'center',
 marginBottom: 25,
 },

 sectionTitle: {
 fontSize: 20,
 fontWeight: '700',
 color: '#30313A',
 marginBottom: 15,
 marginTop: 3,
 },

 settingsGroup: {
 backgroundColor: '#F0F1F5',
 borderWidth: 1,
 borderColor: '#E1E3E9',
 borderRadius: 18,
 overflow: 'hidden',
 marginBottom: 25,
 },

 settingRow: {
 minHeight: 78,
 paddingHorizontal: 13,
 paddingVertical: 11,
 flexDirection: 'row',
 alignItems: 'center',
 },

 iconBox: {
 width: 46,
 height: 46,
 borderRadius: 13,
 backgroundColor: '#E5E9F5',
 alignItems: 'center',
 justifyContent: 'center',
 marginRight: 13,
 },

 rowInfo: {
 flex: 1,
 },

 rowTitle: {
 fontSize: 16,
 fontWeight: '700',
 color: '#30313A',
 marginBottom: 4,
 },

 rowSubtitle: {
 fontSize: 14,
 color: '#858895',
 },

 separator: {
 height: 1,
 backgroundColor: '#E2E3E9',
 marginLeft: 72,
 },
});