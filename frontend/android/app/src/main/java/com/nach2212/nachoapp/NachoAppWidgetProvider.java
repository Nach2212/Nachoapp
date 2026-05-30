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
                String weightStr = "Sin datos";
                String savingsStr = "Sin datos";
                
                try {
                    // 1. Fetch Weight Data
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

                try {
                    // 2. Fetch Goals Data
                    String goalsJson = makeHttpGetRequest(BACKEND_URL + "/goals");
                    if (goalsJson != null) {
                        JSONArray goalsArr = new JSONArray(goalsJson);
                        JSONObject firstFinancialGoal = null;
                        for (int i = 0; i < goalsArr.length(); i++) {
                            JSONObject goal = goalsArr.getJSONObject(i);
                            if ("financial".equals(goal.getString("type"))) {
                                firstFinancialGoal = goal;
                                break;
                            }
                        }
                        if (firstFinancialGoal != null) {
                            double current = firstFinancialGoal.getDouble("currentAmount");
                            double target = firstFinancialGoal.getDouble("targetAmount");
                            savingsStr = formatCLP(current) + " / " + formatCLP(target);
                        }
                    }
                } catch (Exception e) {
                    savingsStr = "Error";
                }

                final String finalWeight = weightStr;
                final String finalSavings = savingsStr;

                // Update UI on main UI Thread
                new Handler(Looper.getMainLooper()).post(new Runnable() {
                    @Override
                    public void run() {
                        for (int appWidgetId : appWidgetIds) {
                            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.nacho_widget_layout);
                            views.setTextViewText(R.id.widget_weight_text, finalWeight);
                            views.setTextViewText(R.id.widget_savings_text, finalSavings);
                            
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
