package com.nach2212.nachoapp;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.NumberFormat;
import java.util.Locale;

public class NachoAppWidgetProvider extends AppWidgetProvider {

    private static final String ACTION_REFRESH = "com.nach2212.nachoapp.ACTION_REFRESH";
    private static final String BACKEND_URL = "https://nachoapp-backend.onrender.com/api";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
            ComponentName watchWidget = new ComponentName(context, NachoAppWidgetProvider.class);
            int[] appWidgetIds = appWidgetManager.getAppWidgetIds(watchWidget);
            
            // Set temporary loading status
            for (int appWidgetId : appWidgetIds) {
                RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nacho_widget_layout);
                views.setTextViewText(R.id.widget_weight_text, "Sincronizando...");
                views.setTextViewText(R.id.widget_savings_text, "Sincronizando...");
                appWidgetManager.updateAppWidget(appWidgetId, views);
            }

            // Fetch fresh data in a background thread
            fetchDataAndRefresh(context, appWidgetManager, appWidgetIds);
        }
    }

    private static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nacho_widget_layout);

        // Bind Sync button click to ACTION_REFRESH broadcast
        Intent intent = new Intent(context, NachoAppWidgetProvider.class);
        intent.setAction(ACTION_REFRESH);
        
        // Pending intent flag compatibility (for Android 12+)
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        
        PendingIntent pendingIntent = PendingIntent.getBroadcast(context, 0, intent, flags);
        views.setOnClickPendingIntent(R.id.widget_refresh_button, pendingIntent);

        appWidgetManager.updateAppWidget(appWidgetId, views);

        // Trigger immediate background update
        fetchDataAndRefresh(context, appWidgetManager, new int[]{appWidgetId});
    }

    private static void fetchDataAndRefresh(final Context context, final AppWidgetManager appWidgetManager, final int[] appWidgetIds) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                double availableMoney = 0;
                double savedMoney = 0;
                String weightStr = "Sin datos";
                
                try {
                    // 1. Fetch Profile Data
                    String profileJson = makeHttpGetRequest(BACKEND_URL + "/profile");
                    if (profileJson != null) {
                        JSONObject profileObj = new JSONObject(profileJson);
                        availableMoney = profileObj.optDouble("availableMoney", 0);
                        savedMoney = profileObj.optDouble("savedMoney", 0);
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                }

                try {
                    // 2. Fetch Weight Data
                    String weightsJson = makeHttpGetRequest(BACKEND_URL + "/weights");
                    if (weightsJson != null) {
                        JSONArray weightsArr = new JSONArray(weightsJson);
                        if (weightsArr.length() > 0) {
                            JSONObject latestWeightObj = weightsArr.getJSONObject(weightsArr.length() - 1);
                            double weightVal = latestWeightObj.getDouble("weight");
                            weightStr = String.format(Locale.getDefault(), "%.1f kg", weightVal);
                        }
                    }
                } catch (Exception e) {
                    weightStr = "Error";
                }

                final double finalAvailableMoney = availableMoney;
                final double finalSavedMoney = savedMoney;
                final String finalWeight = weightStr;

                // Update UI on main UI Thread
                new Handler(Looper.getMainLooper()).post(new Runnable() {
                    @Override
                    public void run() {
                        int hour = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY);
                        
                        String title = "NachoApp // Core";
                        String label1 = "Saldo actual: ";
                        String val1 = formatCLP(finalAvailableMoney);
                        String label2 = "Meta Ahorro: ";
                        String val2 = formatCLP(finalSavedMoney);
                        String statusText = "Modo Cloud activo";

                        if (hour >= 6 && hour < 12) {
                            title = "¡Buenos días, Nacho! 🌅";
                            label1 = "Saldo actual: ";
                            val1 = formatCLP(finalAvailableMoney);
                            label2 = "Último Peso: ";
                            val2 = finalWeight;
                            statusText = "Revisión matutina activa";
                        } else if (hour >= 12 && hour < 20) {
                            title = "¡Buenas tardes! ⚡";
                            label1 = "Dinero ahorrado: ";
                            val1 = formatCLP(finalSavedMoney);
                            label2 = "Saldo disponible: ";
                            val2 = formatCLP(finalAvailableMoney);
                            statusText = "Sigue progresando";
                        } else {
                            title = "¡Check financiero! 🌙";
                            label1 = "Saldo actual: ";
                            val1 = formatCLP(finalAvailableMoney);
                            label2 = "Reporte de Hoy: ";
                            val2 = "Pendiente";
                            statusText = "Sube tu pantallazo de hoy";
                        }

                        for (int appWidgetId : appWidgetIds) {
                            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nacho_widget_layout);
                            
                            views.setTextViewText(R.id.widget_title, title);
                            views.setTextViewText(R.id.widget_label_1, label1);
                            views.setTextViewText(R.id.widget_weight_text, val1);
                            views.setTextViewText(R.id.widget_label_2, label2);
                            views.setTextViewText(R.id.widget_savings_text, val2);
                            views.setTextViewText(R.id.widget_status, statusText);
                            
                            // Re-bind PendingIntent to make sure button keeps working
                            Intent intent = new Intent(context, NachoAppWidgetProvider.class);
                            intent.setAction(ACTION_REFRESH);
                            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
                                flags |= PendingIntent.FLAG_IMMUTABLE;
                            }
                            PendingIntent pendingIntent = PendingIntent.getBroadcast(context, 0, intent, flags);
                            views.setOnClickPendingIntent(R.id.widget_refresh_button, pendingIntent);
                            
                            appWidgetManager.updateAppWidget(appWidgetId, views);
                        }
                    }
                });
            }
        }).start();
    }

    private static String makeHttpGetRequest(String urlStr) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);

            int responseCode = conn.getResponseCode();
            if (responseCode == HttpURLConnection.HTTP_OK) {
                BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
                reader.close();
                return sb.toString();
            }
        } catch (Exception e) {
            e.printStackTrace();
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
        return null;
    }

    private static String formatCLP(double val) {
        NumberFormat nf = NumberFormat.getCurrencyInstance(new Locale("es", "CL"));
        nf.setMaximumFractionDigits(0);
        return nf.format(val);
    }
}
