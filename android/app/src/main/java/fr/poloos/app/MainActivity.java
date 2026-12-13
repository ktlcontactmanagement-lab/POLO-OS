package fr.poloos.app;

import android.os.Bundle;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Greffon de preuve de concept : lancement d'applications et fiche de l'appareil.
        registerPlugin(AppLauncherPlugin.class);
        super.onCreate(savedInstanceState);
        // Tant que Polo OS est au premier plan, l'écran ne se met pas en veille.
        // Sans effet sur la gestion d'alimentation de l'autoradio (MCU) ni sur la caméra de recul.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}
