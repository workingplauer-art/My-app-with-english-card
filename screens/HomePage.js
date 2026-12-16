import React from 'react';
import {
 View,
 Text,
 StyleSheet,
 ScrollView,
 TouchableOpacity,
 Dimensions,
} from 'react-native';

const { width } = Dimensions.get('window');

export default function HomePage({ navigation }) {
 return (
 <ScrollView
 style={styles.container}
 contentContainerStyle={styles.content}
 showsVerticalScrollIndicator={false}
 >
 <Text style={styles.title}>Главная</Text>

 <View style={styles.greeting}>
 <Text style={styles.greetingTitle}>Привет</Text>
 <Text style={styles.greetingSubtitle}>
 Готов учить новые слова?
 </Text>
 </View>

 <View style={styles.goalSection}>
 <Text style={styles.goalTitle}>Твоя цель сегодня</Text>
 <Text style={styles.goalProgress}>0 / 5 слов</Text>

 <View style={styles.progressBackground}>
 <View style={styles.progressFill} />
 </View>
 </View>

 <View style={styles.messageCard}>
 <Text style={styles.messageText}>
 Вы еще не начали учить?
 </Text>
 <Text style={styles.messageText}>
 Начните с 5 слов
 </Text>
 </View>

 <View style={styles.startSection}>
 <Text style={styles.startTitle}>Хотите начать?</Text>

 <TouchableOpacity
 style={styles.cardsButton}
 activeOpacity={0.8}
 onPress={() => navigation.navigate('Cards')}
 >
 <Text style={styles.cardsButtonText}>Карточки</Text>
 </TouchableOpacity>
 </View>

 <TouchableOpacity
 style={styles.imagePlaceholder}
 activeOpacity={0.9}
 onPress={() => navigation.navigate('Cards')}
 />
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
 paddingBottom: 30,
 },

 title: {
 fontSize: 28,
 fontWeight: '500',
 color: '#30313A',
 textAlign: 'center',
 marginBottom: 20,
 },

 greeting: {
 marginBottom: 28,
 paddingHorizontal: 4,
 },

 greetingTitle: {
 fontSize: 18,
 fontWeight: '600',
 color: '#30313A',
 marginBottom: 14,
 },

 greetingSubtitle: {
 fontSize: 17,
 color: '#444650',
 },

 goalSection: {
 marginBottom: 28,
 paddingHorizontal: 4,
 },

 goalTitle: {
 fontSize: 15,
 color: '#343641',
 },

 goalProgress: {
 fontSize: 16,
 color: '#343641',
 marginTop: 2,
 marginBottom: 8,
 },

 progressBackground: {
 height: 5,
 backgroundColor: '#D8D9DF',
 borderRadius: 5,
 overflow: 'hidden',
 },

 progressFill: {
 width: '0%',
 height: '100%',
 backgroundColor: '#4055D6',
 borderRadius: 5,
 },

 messageCard: {
 backgroundColor: '#F0F1F5',
 borderWidth: 1,
 borderColor: '#D9DBE4',
 borderRadius: 18,
 padding: 14,
 marginBottom: 60,
 },

 messageText: {
 fontSize: 20,
 lineHeight: 27,
 color: '#303B70',
 fontWeight: '500',
 },

 startSection: {
 alignItems: 'center',
 marginBottom: 30,
 },

 startTitle: {
 width: '100%',
 textAlign: 'center',
 fontSize: 24,
 color: '#C58A43',
 borderWidth: 1,
 borderColor: '#E1E1E5',
 borderRadius: 16,
 paddingVertical: 8,
 marginBottom: 10,
 },

 cardsButton: {
 width: '88%',
 backgroundColor: '#4055D6',
 paddingVertical: 11,
 borderRadius: 12,
 alignItems: 'center',
 },

 cardsButtonText: {
 color: '#FFFFFF',
 fontSize: 22,
 fontWeight: '500',
 },

 imagePlaceholder: {
 width: '88%',
 height: 205,
 alignSelf: 'center',
 backgroundColor: '#263D59',
 borderRadius: 18,
 },
});