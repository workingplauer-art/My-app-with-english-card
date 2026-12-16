import React from 'react';
import {View,Text,StyleSheet,ScrollView,
} from 'react-native';

const weekData = [
 { day: 'Пн', value: 0 },
 { day: 'Вт', value: 0 },
 { day: 'Ср', value: 0 },
 { day: 'Чт', value: 0 },
 { day: 'Пт', value: 0 },
 { day: 'Сб', value: 0 },
 { day: 'Вс', value: 5 },
];

export default function StatisticsPage() {
 return (
 <ScrollView
 style={styles.container}
 contentContainerStyle={styles.content}
 showsVerticalScrollIndicator={false}
 >
 <Text style={styles.title}>Статистика</Text>

 {/* Цель на сегодня */}
 <View style={styles.goalCard}>
 <View style={styles.cardHeader}>
 <Text style={styles.cardTitle}>Цель на сегодня</Text>

 <View style={styles.doneBadge}>
 <Text style={styles.doneText}>Готово</Text>
 </View>
 </View>

 <Text style={styles.goalValue}>5 / 5 карточек</Text>

 <View style={styles.progressBackground}>
 <View style={styles.progressFill} />
 </View>
 </View>

 {/* Активность */}
 <View style={styles.activityCard}>
 <View style={styles.cardHeader}>
 <Text style={styles.cardTitle}>Активность</Text>

 <View style={styles.daysBadge}>
 <Text style={styles.daysText}>7 дней</Text>
 </View>
 </View>

 <Text style={styles.chartSubtitle}>
 Карточек за день
 </Text>

 <View style={styles.chart}>
 {weekData.map((item, index) => (
 <View style={styles.chartColumn} key={item.day}>
 <Text style={styles.barValue}>
 {item.value}
 </Text>

 <View style={styles.barArea}>
 <View
 style={[
 styles.bar,
 item.value > 0
 ? styles.activeBar
 : styles.emptyBar,
 ]}
 />
 </View>

 <Text
 style={[
 styles.dayLabel,
 index === 6 && styles.activeDayLabel,
 ]}
 >
 {item.day}
 </Text>
 </View>
 ))}
 </View>

 <View style={styles.weekTotal}>
 <Text style={styles.weekTotalLabel}>
 Всего за неделю
 </Text>

 <Text style={styles.weekTotalValue}>
 15 карточек
 </Text>
 </View>
 </View>

 {/* Итоги */}
 <View style={styles.summary}>
 <View style={styles.summaryItem}>
 <Text style={styles.summaryNumber}>1</Text>
 <Text style={styles.summaryLabel}>
 Дня занятий
 </Text>
 </View>

 <View style={styles.summaryItem}>
 <Text style={styles.summaryNumber}>1</Text>
 <Text style={styles.summaryLabel}>
 Набор завершён
 </Text>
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
 marginBottom: 35,
 },

 goalCard: {
 backgroundColor: '#F0F1F5',
 borderWidth: 1,
 borderColor: '#DDE0E8',
 borderRadius: 18,
 padding: 16,
 marginBottom: 20,
 },

 cardHeader: {
 flexDirection: 'row',
 alignItems: 'center',
 justifyContent: 'space-between',
 },

 cardTitle: {
 fontSize: 18,
 fontWeight: '700',
 color: '#30313A',
 },

 doneBadge: {
 backgroundColor: '#E2EBD8',
 paddingHorizontal: 10,
 paddingVertical: 5,
 borderRadius: 8,
 },

 doneText: {
 color: '#526A37',
 fontSize: 13,
 fontWeight: '700',
 },

 goalValue: {
 fontSize: 27,
 fontWeight: '700',
 color: '#30334B',
 marginTop: 13,
 marginBottom: 10,
 },

 progressBackground: {
 height: 7,
 borderRadius: 8,
 backgroundColor: '#D9DCE8',
 overflow: 'hidden',
 },

 progressFill: {
 width: '100%',
 height: '100%',
 backgroundColor: '#4145B9',
 borderRadius: 8,
 },

 activityCard: {
 backgroundColor: '#F0F1F5',
 borderWidth: 1,
 borderColor: '#E0E2E9',
 borderRadius: 18,
 padding: 16,
 marginBottom: 35,
 },

 daysBadge: {
 backgroundColor: '#E4E6F3',
 paddingHorizontal: 10,
 paddingVertical: 5,
 borderRadius: 8,
 },

 daysText: {
 color: '#414A9B',
 fontSize: 13,
 fontWeight: '600',
 },

 chartSubtitle: {
 fontSize: 14,
 color: '#686B76',
 marginTop: 15,
 },

 chart: {
 flexDirection: 'row',
 justifyContent: 'space-between',
 alignItems: 'flex-end',
 marginTop: 18,
 height: 130,
 },

 chartColumn: {
 flex: 1,
 alignItems: 'center',
 height: '100%',
 justifyContent: 'flex-end',
 },

 barValue: {
 fontSize: 13,
 color: '#696D7C',
 marginBottom: 5,
 },

 barArea: {
 height: 75,
 justifyContent: 'flex-end',
 alignItems: 'center',
 },

 bar: {
 width: 21,
 borderRadius: 6,
 },

 activeBar: {
 height: 72,
 backgroundColor: '#4654D4',
 },

 emptyBar: {
 height: 3,
 backgroundColor: '#D5D7DF',
 },

 dayLabel: {
 fontSize: 13,
 color: '#777B88',
 marginTop: 8,
 },

 activeDayLabel: {
 color: '#4145B9',
 fontWeight: '700',
 },

 weekTotal: {
 flexDirection: 'row',
 justifyContent: 'space-between',
 marginTop: 22,
 },

 weekTotalLabel: {
 fontSize: 14,
 color: '#777B88',
 },

 weekTotalValue: {
 fontSize: 15,
 color: '#4145B9',
 fontWeight: '700',
 },

 summary: {
 flexDirection: 'row',
 justifyContent: 'space-around',
 marginTop: 3,
 },

 summaryItem: {
 alignItems: 'center',
 flex: 1,
 },

 summaryNumber: {
 fontSize: 27,
 fontWeight: '700',
 color: '#4055B8',
 marginBottom: 5,
 },

 summaryLabel: {
 fontSize: 13,
 color: '#777B88',
 textAlign: 'center',
 },
});